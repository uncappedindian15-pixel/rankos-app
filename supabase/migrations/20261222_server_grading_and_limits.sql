-- Scores, first-attempt flags, daily XP and referral rewards were all taken on
-- trust from the browser. These triggers compute or limit them in the database.
-- Calls without an end-user JWT fail closed; no service-role grading bypass.

-- Remembers each first attempt, so deleting and re-submitting cannot earn a new one.
CREATE TABLE IF NOT EXISTS public.first_attempts (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  test_id UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  attempt_id UUID NOT NULL,
  PRIMARY KEY (user_id, test_id)
);
CREATE TABLE IF NOT EXISTS public.xp_daily (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  gained INTEGER NOT NULL
);
-- No policies: only the SECURITY DEFINER triggers below read or write these.
ALTER TABLE public.first_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_daily ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.first_attempts, public.xp_daily FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.grade_attempt()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_test RECORD;
  v_raw JSONB;
  v_questions JSONB;
  v_answers JSONB;
  v_total INT;
  v_answered INT;
  v_correct INT;
  v_pos NUMERIC;
  v_neg NUMERIC;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- A finished attempt is final.
    IF OLD.status = 'completed' THEN
      RETURN NULL;
    END IF;
    NEW.user_id := OLD.user_id;
    NEW.test_id := OLD.test_id;
  END IF;

  NEW.score := 0;
  NEW.max_score := 0;
  NEW.accuracy := 0;
  NEW.correct_count := 0;
  NEW.wrong_count := 0;
  NEW.unattempted_count := 0;
  NEW.is_first_attempt := false;

  IF NEW.status <> 'completed' THEN
    NEW.completed_at := NULL;
    RETURN NEW;
  END IF;

  SELECT positive_marks, negative_marks, is_published, is_free
  INTO v_test
  FROM public.tests
  WHERE id = NEW.test_id;

  -- Same rule as reading the questions; otherwise grading would leak paid answers.
  IF NOT FOUND OR NOT COALESCE(
    public.is_admin()
    OR (v_test.is_published AND (v_test.is_free OR public.has_active_pass())),
    false
  ) THEN
    RAISE EXCEPTION 'No access to this test.';
  END IF;

  SELECT questions_json INTO v_raw FROM public.test_payloads WHERE test_id = NEW.test_id;
  v_questions := CASE
    WHEN jsonb_typeof(v_raw) = 'array' THEN v_raw
    WHEN jsonb_typeof(v_raw -> 'questions') = 'array' THEN v_raw -> 'questions'
    ELSE '[]'::jsonb
  END;
  v_answers := CASE
    WHEN jsonb_typeof(NEW.answers_json -> 'answers') = 'object' THEN NEW.answers_json -> 'answers'
    ELSE '{}'::jsonb
  END;

  SELECT count(*),
         count(*) FILTER (WHERE jsonb_typeof(v_answers -> (q ->> 'id')) = 'number'),
         count(*) FILTER (WHERE v_answers -> (q ->> 'id') = q -> 'correct_index')
  INTO v_total, v_answered, v_correct
  FROM jsonb_array_elements(v_questions) AS q;

  v_pos := COALESCE(v_test.positive_marks, 1);
  v_neg := COALESCE(v_test.negative_marks, 0);

  NEW.correct_count := v_correct;
  NEW.wrong_count := v_answered - v_correct;
  NEW.unattempted_count := v_total - v_answered;
  NEW.score := round(v_correct * v_pos - (v_answered - v_correct) * v_neg, 2);
  NEW.max_score := round(v_total * v_pos, 2);
  NEW.accuracy := CASE WHEN v_answered > 0 THEN round(100.0 * v_correct / v_answered) ELSE 0 END;
  NEW.time_taken_sec := GREATEST(COALESCE(NEW.time_taken_sec, 0), v_answered);
  NEW.completed_at := now();
  NEW.answers_json := COALESCE(NEW.answers_json, '{}'::jsonb) || jsonb_build_object(
    'scorePct', CASE WHEN NEW.max_score > 0 THEN GREATEST(0, round(100 * NEW.score / NEW.max_score)) ELSE 0 END
  );

  IF NEW.attempt_kind = 'official' THEN
    INSERT INTO public.first_attempts (user_id, test_id, attempt_id)
    VALUES (NEW.user_id, NEW.test_id, NEW.id)
    ON CONFLICT (user_id, test_id) DO NOTHING;
    NEW.is_first_attempt := FOUND;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_grade_attempt ON public.attempts;
CREATE TRIGGER trg_grade_attempt
  BEFORE INSERT OR UPDATE ON public.attempts
  FOR EACH ROW
  EXECUTE FUNCTION public.grade_attempt();

-- Most XP comes from work the server cannot verify (drills, notes), so limit
-- how much one account can add per day instead.
CREATE OR REPLACE FUNCTION public.cap_profile_xp()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_daily_cap CONSTANT INT := 6000;
  v_used INT;
  v_grant INT;
BEGIN
  IF auth.uid() IS NULL OR auth.uid() <> NEW.id OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  NEW.total_xp := GREATEST(0, COALESCE(NEW.total_xp, 0));
  IF NEW.total_xp <= OLD.total_xp THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.xp_daily (user_id, day, gained)
  VALUES (NEW.id, current_date, 0)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT CASE WHEN day = current_date THEN gained ELSE 0 END
  INTO v_used
  FROM public.xp_daily
  WHERE user_id = NEW.id
  FOR UPDATE;

  v_grant := GREATEST(0, LEAST(NEW.total_xp - OLD.total_xp, v_daily_cap - v_used));

  UPDATE public.xp_daily SET day = current_date, gained = v_used + v_grant WHERE user_id = NEW.id;
  NEW.total_xp := OLD.total_xp + v_grant;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cap_profile_xp ON public.profiles;
CREATE TRIGGER trg_cap_profile_xp
  BEFORE UPDATE OF total_xp ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.cap_profile_xp();

CREATE OR REPLACE FUNCTION public.qualify_student_referral_on_test_submit()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_ref RECORD;
  v_referrer RECORD;
  v_prev_qualified INT := 0;
  v_new_ordinal INT := 0;
  v_raw_days INT := 5;
  v_remaining_cap INT := 0;
  v_grant_days INT := 0;
  v_new_expiry TIMESTAMPTZ;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('qualified', false, 'reason', 'unauthenticated');
  END IF;

  SELECT *
  INTO v_ref
  FROM public.student_referrals
  WHERE referee_id = v_uid
    AND status = 'signed_up'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('qualified', false, 'reason', 'no_pending_referral');
  END IF;

  -- The friend must have really taken a test (scores are graded by grade_attempt).
  IF NOT EXISTS (
    SELECT 1 FROM public.attempts
    WHERE user_id = v_uid AND status = 'completed' AND correct_count + wrong_count >= 10
  ) THEN
    RETURN jsonb_build_object('qualified', false, 'reason', 'no_graded_test');
  END IF;

  SELECT id, pro_expires_at, free_referral_days_earned
  INTO v_referrer
  FROM public.profiles
  WHERE id = v_ref.referrer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('qualified', false, 'reason', 'referrer_missing');
  END IF;

  SELECT count(*)::INT
  INTO v_prev_qualified
  FROM public.student_referrals
  WHERE referrer_id = v_ref.referrer_id
    AND status IN ('qualified', 'converted');

  v_new_ordinal := v_prev_qualified + 1;
  -- +5 days per qualified friend + automatic +5 days milestone bonus on 5th qualified friend (30d total)
  v_raw_days := CASE WHEN v_new_ordinal = 5 THEN 10 ELSE 5 END;

  v_remaining_cap := GREATEST(0, 60 - COALESCE(v_referrer.free_referral_days_earned, 0));
  v_grant_days := LEAST(v_raw_days, v_remaining_cap);

  PERFORM set_config('app.allow_profile_system_write', 'on', true);

  UPDATE public.student_referrals
  SET status = 'qualified',
      qualified_at = now(),
      reward_days_granted = v_grant_days
  WHERE id = v_ref.id;

  IF v_grant_days > 0 THEN
    v_new_expiry := GREATEST(now(), COALESCE(v_referrer.pro_expires_at, now())) + make_interval(days => v_grant_days);

    UPDATE public.profiles
    SET free_referral_days_earned = COALESCE(free_referral_days_earned, 0) + v_grant_days,
        pro_expires_at = v_new_expiry,
        updated_at = now()
    WHERE id = v_referrer.id;
  END IF;

  RETURN jsonb_build_object(
    'qualified', true,
    'reward_days_granted', v_grant_days,
    'qualified_ordinal', v_new_ordinal,
    'milestone_bonus', (v_new_ordinal = 5),
    'cap_reached', (v_remaining_cap = 0)
  );
END;
$$;
