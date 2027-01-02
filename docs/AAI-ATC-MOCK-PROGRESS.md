# AAI JE (ATC) content tracker — chapter mock phase

Status: `-` not started · `draft` uploaded, unpublished · `live` published.
Supabase is the truth. If this table disagrees with `content-engine/aatc/sql/status.sql`, fix this table.
Changed only by `node content-engine/aatc-mock.mjs --mark <slug> <-|draft|live>`.
Mock rules: `content-engine/aatc/types/mock.md` and the subject prompts in `content-engine/aatc/mock-subjects/`.
This is the MOCK tracker. The PYQ-phase products live in `docs/AAI-ATC-PROGRESS.md`; never mix the two here.
One chapter = 80 questions = 4 sets x 20. Two sets (40 Q) are written per batch.

Phase 2, by the owner's instruction: **chapter mocks** — every chapter of every subject, 4 sets x 20 = 80 Q each.
Physics 28 + Maths 25 + English 8 + Reasoning 12 + Quant 12 + GK 9 = 94 chapters = **376 sets = 7,520 questions**.
Every mock item is new (no PYQ repeat), pattern-based, 10+2 NCERT Class XI-XII level (no B.Sc. depth),
carries the label `Mock — <chapter> set N` with no source, and is uploaded unpublished (`is_published = false`).

## Mock sets

| # | Product | slug | Q | label | status |
|---|---|---|---|---|---|
| 1 | AAI ATC Physics — Current Electricity Mock Set 1 of 4 | aai-je-atc-mock-current-electricity-s1 | 20 | Mock Physics Current Electricity set 1 (not a PYQ) | live |
| 2 | AAI ATC Physics — Current Electricity Mock Set 2 of 4 | aai-je-atc-mock-current-electricity-s2 | 20 | Mock Physics Current Electricity set 2 (not a PYQ) | live |
| 3 | AAI ATC Physics — Current Electricity Mock Set 3 of 4 | aai-je-atc-mock-current-electricity-s3 | 20 | Mock Physics Current Electricity set 3 (not a PYQ) | live |
| 4 | AAI ATC Physics — Current Electricity Mock Set 4 of 4 | aai-je-atc-mock-current-electricity-s4 | 20 | Mock Physics Current Electricity set 4 (not a PYQ) | live |
| 5 | AAI ATC Physics — Electromagnetic Waves Mock Set 1 of 4 | aai-je-atc-mock-electromagnetic-waves-s1 | 20 | Mock Physics Electromagnetic Waves set 1 (not a PYQ) | live |
| 6 | AAI ATC Physics — Electromagnetic Waves Mock Set 2 of 4 | aai-je-atc-mock-electromagnetic-waves-s2 | 20 | Mock Physics Electromagnetic Waves set 2 (not a PYQ) | live |
| 7 | AAI ATC Physics — Electromagnetic Waves Mock Set 3 of 4 | aai-je-atc-mock-electromagnetic-waves-s3 | 20 | Mock Physics Electromagnetic Waves set 3 (not a PYQ) | live |
| 8 | AAI ATC Physics — Electromagnetic Waves Mock Set 4 of 4 | aai-je-atc-mock-electromagnetic-waves-s4 | 20 | Mock Physics Electromagnetic Waves set 4 (not a PYQ) | live |
| 9 | AAI ATC Physics — Ray Optics Optical Instruments Mock Set 1 of 4 | aai-je-atc-mock-ray-optics-optical-instruments-s1 | 20 | Mock Physics Ray Optics Optical Instruments set 1 (not a PYQ) | live |
| 10 | AAI ATC Physics — Ray Optics Optical Instruments Mock Set 2 of 4 | aai-je-atc-mock-ray-optics-optical-instruments-s2 | 20 | Mock Physics Ray Optics Optical Instruments set 2 (not a PYQ) | live |
| 11 | AAI ATC Physics — Ray Optics Optical Instruments Mock Set 3 of 4 | aai-je-atc-mock-ray-optics-optical-instruments-s3 | 20 | Mock Physics Ray Optics Optical Instruments set 3 (not a PYQ) | live |
| 12 | AAI ATC Physics — Ray Optics Optical Instruments Mock Set 4 of 4 | aai-je-atc-mock-ray-optics-optical-instruments-s4 | 20 | Mock Physics Ray Optics Optical Instruments set 4 (not a PYQ) | live |
| 13 | AAI ATC Physics — Electric Charges and Fields Mock Set 1 of 4 | aai-je-atc-mock-electric-charges-and-fields-s1 | 20 | Mock Physics Electric Charges and Fields set 1 (not a PYQ) | live |
| 14 | AAI ATC Physics — Electric Charges and Fields Mock Set 2 of 4 | aai-je-atc-mock-electric-charges-and-fields-s2 | 20 | Mock Physics Electric Charges and Fields set 2 (not a PYQ) | live |
| 15 | AAI ATC Physics — Electric Charges and Fields Mock Set 3 of 4 | aai-je-atc-mock-electric-charges-and-fields-s3 | 20 | Mock Physics Electric Charges and Fields set 3 (not a PYQ) | live |
| 16 | AAI ATC Physics — Electric Charges and Fields Mock Set 4 of 4 | aai-je-atc-mock-electric-charges-and-fields-s4 | 20 | Mock Physics Electric Charges and Fields set 4 (not a PYQ) | live |
| 17 | AAI ATC Physics — Laws of Motion Mock Set 1 of 4 | aai-je-atc-mock-laws-of-motion-s1 | 20 | Mock Physics Laws of Motion set 1 (not a PYQ) | live |
| 18 | AAI ATC Physics — Laws of Motion Mock Set 2 of 4 | aai-je-atc-mock-laws-of-motion-s2 | 20 | Mock Physics Laws of Motion set 2 (not a PYQ) | live |
| 19 | AAI ATC Physics — Laws of Motion Mock Set 3 of 4 | aai-je-atc-mock-laws-of-motion-s3 | 20 | Mock Physics Laws of Motion set 3 (not a PYQ) | live |
| 20 | AAI ATC Physics — Laws of Motion Mock Set 4 of 4 | aai-je-atc-mock-laws-of-motion-s4 | 20 | Mock Physics Laws of Motion set 4 (not a PYQ) | live |
| 21 | AAI ATC Physics — Atoms Mock Set 1 of 4 | aai-je-atc-mock-atoms-s1 | 20 | Mock Physics Atoms set 1 (not a PYQ) | live |
| 22 | AAI ATC Physics — Atoms Mock Set 2 of 4 | aai-je-atc-mock-atoms-s2 | 20 | Mock Physics Atoms set 2 (not a PYQ) | live |
| 23 | AAI ATC Physics — Atoms Mock Set 3 of 4 | aai-je-atc-mock-atoms-s3 | 20 | Mock Physics Atoms set 3 (not a PYQ) | live |
| 24 | AAI ATC Physics — Atoms Mock Set 4 of 4 | aai-je-atc-mock-atoms-s4 | 20 | Mock Physics Atoms set 4 (not a PYQ) | live |
| 25 | AAI ATC Physics — Alternating Current Mock Set 1 of 4 | aai-je-atc-mock-alternating-current-s1 | 20 | Mock Physics Alternating Current set 1 (not a PYQ) | live |
| 26 | AAI ATC Physics — Alternating Current Mock Set 2 of 4 | aai-je-atc-mock-alternating-current-s2 | 20 | Mock Physics Alternating Current set 2 (not a PYQ) | live |
| 27 | AAI ATC Physics — Alternating Current Mock Set 3 of 4 | aai-je-atc-mock-alternating-current-s3 | 20 | Mock Physics Alternating Current set 3 (not a PYQ) | live |
| 28 | AAI ATC Physics — Alternating Current Mock Set 4 of 4 | aai-je-atc-mock-alternating-current-s4 | 20 | Mock Physics Alternating Current set 4 (not a PYQ) | live |
| 29 | AAI ATC Physics — Semiconductor Electronics Mock Set 1 of 4 | aai-je-atc-mock-semiconductor-electronics-s1 | 20 | Mock Physics Semiconductor Electronics set 1 (not a PYQ) | live |
| 30 | AAI ATC Physics — Semiconductor Electronics Mock Set 2 of 4 | aai-je-atc-mock-semiconductor-electronics-s2 | 20 | Mock Physics Semiconductor Electronics set 2 (not a PYQ) | live |
| 31 | AAI ATC Physics — Semiconductor Electronics Mock Set 3 of 4 | aai-je-atc-mock-semiconductor-electronics-s3 | 20 | Mock Physics Semiconductor Electronics set 3 (not a PYQ) | live |
| 32 | AAI ATC Physics — Semiconductor Electronics Mock Set 4 of 4 | aai-je-atc-mock-semiconductor-electronics-s4 | 20 | Mock Physics Semiconductor Electronics set 4 (not a PYQ) | live |
| 33 | AAI ATC Physics — Nuclei Mock Set 1 of 4 | aai-je-atc-mock-nuclei-s1 | 20 | Mock Physics Nuclei set 1 (not a PYQ) | live |
| 34 | AAI ATC Physics — Nuclei Mock Set 2 of 4 | aai-je-atc-mock-nuclei-s2 | 20 | Mock Physics Nuclei set 2 (not a PYQ) | live |
| 35 | AAI ATC Physics — Nuclei Mock Set 3 of 4 | aai-je-atc-mock-nuclei-s3 | 20 | Mock Physics Nuclei set 3 (not a PYQ) | live |
| 36 | AAI ATC Physics — Nuclei Mock Set 4 of 4 | aai-je-atc-mock-nuclei-s4 | 20 | Mock Physics Nuclei set 4 (not a PYQ) | live |
| 37 | AAI ATC Physics — Work Energy and Power Mock Set 1 of 4 | aai-je-atc-mock-work-energy-and-power-s1 | 20 | Mock Physics Work Energy and Power set 1 (not a PYQ) | live |
| 38 | AAI ATC Physics — Work Energy and Power Mock Set 2 of 4 | aai-je-atc-mock-work-energy-and-power-s2 | 20 | Mock Physics Work Energy and Power set 2 (not a PYQ) | live |
| 39 | AAI ATC Physics — Work Energy and Power Mock Set 3 of 4 | aai-je-atc-mock-work-energy-and-power-s3 | 20 | Mock Physics Work Energy and Power set 3 (not a PYQ) | live |
| 40 | AAI ATC Physics — Work Energy and Power Mock Set 4 of 4 | aai-je-atc-mock-work-energy-and-power-s4 | 20 | Mock Physics Work Energy and Power set 4 (not a PYQ) | live |
| 41 | AAI ATC Physics — Moving Charges and Magnetism Mock Set 1 of 4 | aai-je-atc-mock-moving-charges-and-magnetism-s1 | 20 | Mock Physics Moving Charges and Magnetism set 1 (not a PYQ) | live |
| 42 | AAI ATC Physics — Moving Charges and Magnetism Mock Set 2 of 4 | aai-je-atc-mock-moving-charges-and-magnetism-s2 | 20 | Mock Physics Moving Charges and Magnetism set 2 (not a PYQ) | live |
| 43 | AAI ATC Physics — Moving Charges and Magnetism Mock Set 3 of 4 | aai-je-atc-mock-moving-charges-and-magnetism-s3 | 20 | Mock Physics Moving Charges and Magnetism set 3 (not a PYQ) | live |
| 44 | AAI ATC Physics — Moving Charges and Magnetism Mock Set 4 of 4 | aai-je-atc-mock-moving-charges-and-magnetism-s4 | 20 | Mock Physics Moving Charges and Magnetism set 4 (not a PYQ) | live |
| 45 | AAI ATC Physics — Electromagnetic Induction Mock Set 1 of 4 | aai-je-atc-mock-electromagnetic-induction-s1 | 20 | Mock Physics Electromagnetic Induction set 1 (not a PYQ) | live |
| 46 | AAI ATC Physics — Electromagnetic Induction Mock Set 2 of 4 | aai-je-atc-mock-electromagnetic-induction-s2 | 20 | Mock Physics Electromagnetic Induction set 2 (not a PYQ) | live |
| 47 | AAI ATC Physics — Electromagnetic Induction Mock Set 3 of 4 | aai-je-atc-mock-electromagnetic-induction-s3 | 20 | Mock Physics Electromagnetic Induction set 3 (not a PYQ) | live |
| 48 | AAI ATC Physics — Electromagnetic Induction Mock Set 4 of 4 | aai-je-atc-mock-electromagnetic-induction-s4 | 20 | Mock Physics Electromagnetic Induction set 4 (not a PYQ) | live |
| 49 | AAI ATC Physics — Motion in a Plane Mock Set 1 of 4 | aai-je-atc-mock-motion-in-a-plane-s1 | 20 | Mock Physics Motion in a Plane set 1 (not a PYQ) | live |
| 50 | AAI ATC Physics — Motion in a Plane Mock Set 2 of 4 | aai-je-atc-mock-motion-in-a-plane-s2 | 20 | Mock Physics Motion in a Plane set 2 (not a PYQ) | live |
| 51 | AAI ATC Physics — Motion in a Plane Mock Set 3 of 4 | aai-je-atc-mock-motion-in-a-plane-s3 | 20 | Mock Physics Motion in a Plane set 3 (not a PYQ) | live |
| 52 | AAI ATC Physics — Motion in a Plane Mock Set 4 of 4 | aai-je-atc-mock-motion-in-a-plane-s4 | 20 | Mock Physics Motion in a Plane set 4 (not a PYQ) | live |
| 53 | AAI ATC Physics — Units and Measurements Mock Set 1 of 4 | aai-je-atc-mock-units-and-measurements-s1 | 20 | Mock Physics Units and Measurements set 1 (not a PYQ) | live |
| 54 | AAI ATC Physics — Units and Measurements Mock Set 2 of 4 | aai-je-atc-mock-units-and-measurements-s2 | 20 | Mock Physics Units and Measurements set 2 (not a PYQ) | live |
| 55 | AAI ATC Physics — Units and Measurements Mock Set 3 of 4 | aai-je-atc-mock-units-and-measurements-s3 | 20 | Mock Physics Units and Measurements set 3 (not a PYQ) | live |
| 56 | AAI ATC Physics — Units and Measurements Mock Set 4 of 4 | aai-je-atc-mock-units-and-measurements-s4 | 20 | Mock Physics Units and Measurements set 4 (not a PYQ) | live |
| 57 | AAI ATC Physics — Electric Potential and Capacitance Mock Set 1 of 4 | aai-je-atc-mock-electric-potential-and-capacitance-s1 | 20 | Mock Physics Electric Potential and Capacitance set 1 (not a PYQ) | live |
| 58 | AAI ATC Physics — Electric Potential and Capacitance Mock Set 2 of 4 | aai-je-atc-mock-electric-potential-and-capacitance-s2 | 20 | Mock Physics Electric Potential and Capacitance set 2 (not a PYQ) | live |
| 59 | AAI ATC Physics — Electric Potential and Capacitance Mock Set 3 of 4 | aai-je-atc-mock-electric-potential-and-capacitance-s3 | 20 | Mock Physics Electric Potential and Capacitance set 3 (not a PYQ) | live |
| 60 | AAI ATC Physics — Electric Potential and Capacitance Mock Set 4 of 4 | aai-je-atc-mock-electric-potential-and-capacitance-s4 | 20 | Mock Physics Electric Potential and Capacitance set 4 (not a PYQ) | live |
| 61 | AAI ATC Physics — Motion in a Straight Line Mock Set 1 of 4 | aai-je-atc-mock-motion-in-a-straight-line-s1 | 20 | Mock Physics Motion in a Straight Line set 1 (not a PYQ) | live |
| 62 | AAI ATC Physics — Motion in a Straight Line Mock Set 2 of 4 | aai-je-atc-mock-motion-in-a-straight-line-s2 | 20 | Mock Physics Motion in a Straight Line set 2 (not a PYQ) | live |
| 63 | AAI ATC Physics — Motion in a Straight Line Mock Set 3 of 4 | aai-je-atc-mock-motion-in-a-straight-line-s3 | 20 | Mock Physics Motion in a Straight Line set 3 (not a PYQ) | live |
| 64 | AAI ATC Physics — Motion in a Straight Line Mock Set 4 of 4 | aai-je-atc-mock-motion-in-a-straight-line-s4 | 20 | Mock Physics Motion in a Straight Line set 4 (not a PYQ) | live |
| 65 | AAI ATC Physics — Mechanical Properties of Fluids Mock Set 1 of 4 | aai-je-atc-mock-mechanical-properties-of-fluids-s1 | 20 | Mock Physics Mechanical Properties of Fluids set 1 (not a PYQ) | live |
| 66 | AAI ATC Physics — Mechanical Properties of Fluids Mock Set 2 of 4 | aai-je-atc-mock-mechanical-properties-of-fluids-s2 | 20 | Mock Physics Mechanical Properties of Fluids set 2 (not a PYQ) | live |
| 67 | AAI ATC Physics — Mechanical Properties of Fluids Mock Set 3 of 4 | aai-je-atc-mock-mechanical-properties-of-fluids-s3 | 20 | Mock Physics Mechanical Properties of Fluids set 3 (not a PYQ) | live |
| 68 | AAI ATC Physics — Mechanical Properties of Fluids Mock Set 4 of 4 | aai-je-atc-mock-mechanical-properties-of-fluids-s4 | 20 | Mock Physics Mechanical Properties of Fluids set 4 (not a PYQ) | live |
| 69 | AAI ATC Physics — Wave Optics Mock Set 1 of 4 | aai-je-atc-mock-wave-optics-s1 | 20 | Mock Physics Wave Optics set 1 (not a PYQ) | live |
| 70 | AAI ATC Physics — Wave Optics Mock Set 2 of 4 | aai-je-atc-mock-wave-optics-s2 | 20 | Mock Physics Wave Optics set 2 (not a PYQ) | live |
| 71 | AAI ATC Physics — Wave Optics Mock Set 3 of 4 | aai-je-atc-mock-wave-optics-s3 | 20 | Mock Physics Wave Optics set 3 (not a PYQ) | live |
| 72 | AAI ATC Physics — Wave Optics Mock Set 4 of 4 | aai-je-atc-mock-wave-optics-s4 | 20 | Mock Physics Wave Optics set 4 (not a PYQ) | live |
| 73 | AAI ATC Physics — Kinetic Theory of Gases Mock Set 1 of 4 | aai-je-atc-mock-kinetic-theory-of-gases-s1 | 20 | Mock Physics Kinetic Theory of Gases set 1 (not a PYQ) | live |
| 74 | AAI ATC Physics — Kinetic Theory of Gases Mock Set 2 of 4 | aai-je-atc-mock-kinetic-theory-of-gases-s2 | 20 | Mock Physics Kinetic Theory of Gases set 2 (not a PYQ) | live |
| 75 | AAI ATC Physics — Kinetic Theory of Gases Mock Set 3 of 4 | aai-je-atc-mock-kinetic-theory-of-gases-s3 | 20 | Mock Physics Kinetic Theory of Gases set 3 (not a PYQ) | live |
| 76 | AAI ATC Physics — Kinetic Theory of Gases Mock Set 4 of 4 | aai-je-atc-mock-kinetic-theory-of-gases-s4 | 20 | Mock Physics Kinetic Theory of Gases set 4 (not a PYQ) | live |
| 77 | AAI ATC Physics — Oscillations Mock Set 1 of 4 | aai-je-atc-mock-oscillations-s1 | 20 | Mock Physics Oscillations set 1 (not a PYQ) | live |
| 78 | AAI ATC Physics — Oscillations Mock Set 2 of 4 | aai-je-atc-mock-oscillations-s2 | 20 | Mock Physics Oscillations set 2 (not a PYQ) | live |
| 79 | AAI ATC Physics — Oscillations Mock Set 3 of 4 | aai-je-atc-mock-oscillations-s3 | 20 | Mock Physics Oscillations set 3 (not a PYQ) | live |
| 80 | AAI ATC Physics — Oscillations Mock Set 4 of 4 | aai-je-atc-mock-oscillations-s4 | 20 | Mock Physics Oscillations set 4 (not a PYQ) | live |
| 81 | AAI ATC Physics — Thermodynamics Mock Set 1 of 4 | aai-je-atc-mock-thermodynamics-s1 | 20 | Mock Physics Thermodynamics set 1 (not a PYQ) | live |
| 82 | AAI ATC Physics — Thermodynamics Mock Set 2 of 4 | aai-je-atc-mock-thermodynamics-s2 | 20 | Mock Physics Thermodynamics set 2 (not a PYQ) | live |
| 83 | AAI ATC Physics — Thermodynamics Mock Set 3 of 4 | aai-je-atc-mock-thermodynamics-s3 | 20 | Mock Physics Thermodynamics set 3 (not a PYQ) | live |
| 84 | AAI ATC Physics — Thermodynamics Mock Set 4 of 4 | aai-je-atc-mock-thermodynamics-s4 | 20 | Mock Physics Thermodynamics set 4 (not a PYQ) | live |
| 85 | AAI ATC Physics — Dual Nature of Radiation and Matter Mock Set 1 of 4 | aai-je-atc-mock-dual-nature-of-radiation-and-matter-s1 | 20 | Mock Physics Dual Nature of Radiation and Matter set 1 (not a PYQ) | live |
| 86 | AAI ATC Physics — Dual Nature of Radiation and Matter Mock Set 2 of 4 | aai-je-atc-mock-dual-nature-of-radiation-and-matter-s2 | 20 | Mock Physics Dual Nature of Radiation and Matter set 2 (not a PYQ) | live |
| 87 | AAI ATC Physics — Dual Nature of Radiation and Matter Mock Set 3 of 4 | aai-je-atc-mock-dual-nature-of-radiation-and-matter-s3 | 20 | Mock Physics Dual Nature of Radiation and Matter set 3 (not a PYQ) | live |
| 88 | AAI ATC Physics — Dual Nature of Radiation and Matter Mock Set 4 of 4 | aai-je-atc-mock-dual-nature-of-radiation-and-matter-s4 | 20 | Mock Physics Dual Nature of Radiation and Matter set 4 (not a PYQ) | live |
| 89 | AAI ATC Physics — Mechanical Properties of Solids Mock Set 1 of 4 | aai-je-atc-mock-mechanical-properties-of-solids-s1 | 20 | Mock Physics Mechanical Properties of Solids set 1 (not a PYQ) | live |
| 90 | AAI ATC Physics — Mechanical Properties of Solids Mock Set 2 of 4 | aai-je-atc-mock-mechanical-properties-of-solids-s2 | 20 | Mock Physics Mechanical Properties of Solids set 2 (not a PYQ) | live |
| 91 | AAI ATC Physics — Mechanical Properties of Solids Mock Set 3 of 4 | aai-je-atc-mock-mechanical-properties-of-solids-s3 | 20 | Mock Physics Mechanical Properties of Solids set 3 (not a PYQ) | live |
| 92 | AAI ATC Physics — Mechanical Properties of Solids Mock Set 4 of 4 | aai-je-atc-mock-mechanical-properties-of-solids-s4 | 20 | Mock Physics Mechanical Properties of Solids set 4 (not a PYQ) | live |
| 93 | AAI ATC Physics — Thermal Properties of Matter Mock Set 1 of 4 | aai-je-atc-mock-thermal-properties-of-matter-s1 | 20 | Mock Physics Thermal Properties of Matter set 1 (not a PYQ) | live |
| 94 | AAI ATC Physics — Thermal Properties of Matter Mock Set 2 of 4 | aai-je-atc-mock-thermal-properties-of-matter-s2 | 20 | Mock Physics Thermal Properties of Matter set 2 (not a PYQ) | live |
| 95 | AAI ATC Physics — Thermal Properties of Matter Mock Set 3 of 4 | aai-je-atc-mock-thermal-properties-of-matter-s3 | 20 | Mock Physics Thermal Properties of Matter set 3 (not a PYQ) | live |
| 96 | AAI ATC Physics — Thermal Properties of Matter Mock Set 4 of 4 | aai-je-atc-mock-thermal-properties-of-matter-s4 | 20 | Mock Physics Thermal Properties of Matter set 4 (not a PYQ) | live |
| 97 | AAI ATC Physics — Gravitation Mock Set 1 of 4 | aai-je-atc-mock-gravitation-s1 | 20 | Mock Physics Gravitation set 1 (not a PYQ) | live |
| 98 | AAI ATC Physics — Gravitation Mock Set 2 of 4 | aai-je-atc-mock-gravitation-s2 | 20 | Mock Physics Gravitation set 2 (not a PYQ) | live |
| 99 | AAI ATC Physics — Gravitation Mock Set 3 of 4 | aai-je-atc-mock-gravitation-s3 | 20 | Mock Physics Gravitation set 3 (not a PYQ) | live |
| 100 | AAI ATC Physics — Gravitation Mock Set 4 of 4 | aai-je-atc-mock-gravitation-s4 | 20 | Mock Physics Gravitation set 4 (not a PYQ) | live |
| 101 | AAI ATC Physics — Waves Mock Set 1 of 4 | aai-je-atc-mock-waves-s1 | 20 | Mock Physics Waves set 1 (not a PYQ) | live |
| 102 | AAI ATC Physics — Waves Mock Set 2 of 4 | aai-je-atc-mock-waves-s2 | 20 | Mock Physics Waves set 2 (not a PYQ) | live |
| 103 | AAI ATC Physics — Waves Mock Set 3 of 4 | aai-je-atc-mock-waves-s3 | 20 | Mock Physics Waves set 3 (not a PYQ) | live |
| 104 | AAI ATC Physics — Waves Mock Set 4 of 4 | aai-je-atc-mock-waves-s4 | 20 | Mock Physics Waves set 4 (not a PYQ) | live |
| 105 | AAI ATC Physics — Magnetism and Matter Mock Set 1 of 4 | aai-je-atc-mock-magnetism-and-matter-s1 | 20 | Mock Physics Magnetism and Matter set 1 (not a PYQ) | live |
| 106 | AAI ATC Physics — Magnetism and Matter Mock Set 2 of 4 | aai-je-atc-mock-magnetism-and-matter-s2 | 20 | Mock Physics Magnetism and Matter set 2 (not a PYQ) | live |
| 107 | AAI ATC Physics — Magnetism and Matter Mock Set 3 of 4 | aai-je-atc-mock-magnetism-and-matter-s3 | 20 | Mock Physics Magnetism and Matter set 3 (not a PYQ) | live |
| 108 | AAI ATC Physics — Magnetism and Matter Mock Set 4 of 4 | aai-je-atc-mock-magnetism-and-matter-s4 | 20 | Mock Physics Magnetism and Matter set 4 (not a PYQ) | live |
| 109 | AAI ATC Physics — System of Particles and Rotational Motion Mock Set 1 of 4 | aai-je-atc-mock-system-of-particles-and-rotational-motion-s1 | 20 | Mock Physics System of Particles and Rotational Motion set 1 (not a PYQ) | live |
| 110 | AAI ATC Physics — System of Particles and Rotational Motion Mock Set 2 of 4 | aai-je-atc-mock-system-of-particles-and-rotational-motion-s2 | 20 | Mock Physics System of Particles and Rotational Motion set 2 (not a PYQ) | live |
| 111 | AAI ATC Physics — System of Particles and Rotational Motion Mock Set 3 of 4 | aai-je-atc-mock-system-of-particles-and-rotational-motion-s3 | 20 | Mock Physics System of Particles and Rotational Motion set 3 (not a PYQ) | live |
| 112 | AAI ATC Physics — System of Particles and Rotational Motion Mock Set 4 of 4 | aai-je-atc-mock-system-of-particles-and-rotational-motion-s4 | 20 | Mock Physics System of Particles and Rotational Motion set 4 (not a PYQ) | live |
| 113 | AAI ATC Maths — Relations and Functions Mock Set 1 of 4 | aai-je-atc-mock-relations-and-functions-s1 | 20 | Mock Maths Relations and Functions set 1 (not a PYQ) | draft |
| 114 | AAI ATC Maths — Relations and Functions Mock Set 2 of 4 | aai-je-atc-mock-relations-and-functions-s2 | 20 | Mock Maths Relations and Functions set 2 (not a PYQ) | draft |
| 115 | AAI ATC Maths — Relations and Functions Mock Set 3 of 4 | aai-je-atc-mock-relations-and-functions-s3 | 20 | Mock Maths Relations and Functions set 3 (not a PYQ) | draft |
| 116 | AAI ATC Maths — Relations and Functions Mock Set 4 of 4 | aai-je-atc-mock-relations-and-functions-s4 | 20 | Mock Maths Relations and Functions set 4 (not a PYQ) | draft |
| 117 | AAI ATC Maths — Trigonometric Functions Mock Set 1 of 4 | aai-je-atc-mock-trigonometric-functions-s1 | 20 | Mock Maths Trigonometric Functions set 1 (not a PYQ) | draft |
| 118 | AAI ATC Maths — Trigonometric Functions Mock Set 2 of 4 | aai-je-atc-mock-trigonometric-functions-s2 | 20 | Mock Maths Trigonometric Functions set 2 (not a PYQ) | draft |
| 119 | AAI ATC Maths — Trigonometric Functions Mock Set 3 of 4 | aai-je-atc-mock-trigonometric-functions-s3 | 20 | Mock Maths Trigonometric Functions set 3 (not a PYQ) | draft |
| 120 | AAI ATC Maths — Trigonometric Functions Mock Set 4 of 4 | aai-je-atc-mock-trigonometric-functions-s4 | 20 | Mock Maths Trigonometric Functions set 4 (not a PYQ) | draft |
| 121 | AAI ATC Maths — Three Dimensional Geometry Mock Set 1 of 4 | aai-je-atc-mock-three-dimensional-geometry-s1 | 20 | Mock Maths Three Dimensional Geometry set 1 (not a PYQ) | draft |
| 122 | AAI ATC Maths — Three Dimensional Geometry Mock Set 2 of 4 | aai-je-atc-mock-three-dimensional-geometry-s2 | 20 | Mock Maths Three Dimensional Geometry set 2 (not a PYQ) | draft |
| 123 | AAI ATC Maths — Three Dimensional Geometry Mock Set 3 of 4 | aai-je-atc-mock-three-dimensional-geometry-s3 | 20 | Mock Maths Three Dimensional Geometry set 3 (not a PYQ) | draft |
| 124 | AAI ATC Maths — Three Dimensional Geometry Mock Set 4 of 4 | aai-je-atc-mock-three-dimensional-geometry-s4 | 20 | Mock Maths Three Dimensional Geometry set 4 (not a PYQ) | draft |
| 125 | AAI ATC Maths — Probability Mock Set 1 of 4 | aai-je-atc-mock-probability-s1 | 20 | Mock Maths Probability set 1 (not a PYQ) | draft |
| 126 | AAI ATC Maths — Probability Mock Set 2 of 4 | aai-je-atc-mock-probability-s2 | 20 | Mock Maths Probability set 2 (not a PYQ) | draft |
| 127 | AAI ATC Maths — Probability Mock Set 3 of 4 | aai-je-atc-mock-probability-s3 | 20 | Mock Maths Probability set 3 (not a PYQ) | draft |
| 128 | AAI ATC Maths — Probability Mock Set 4 of 4 | aai-je-atc-mock-probability-s4 | 20 | Mock Maths Probability set 4 (not a PYQ) | draft |
| 129 | AAI ATC Maths — Vector Algebra Mock Set 1 of 4 | aai-je-atc-mock-vector-algebra-s1 | 20 | Mock Maths Vector Algebra set 1 (not a PYQ) | draft |
| 130 | AAI ATC Maths — Vector Algebra Mock Set 2 of 4 | aai-je-atc-mock-vector-algebra-s2 | 20 | Mock Maths Vector Algebra set 2 (not a PYQ) | draft |
| 131 | AAI ATC Maths — Vector Algebra Mock Set 3 of 4 | aai-je-atc-mock-vector-algebra-s3 | 20 | Mock Maths Vector Algebra set 3 (not a PYQ) | draft |
| 132 | AAI ATC Maths — Vector Algebra Mock Set 4 of 4 | aai-je-atc-mock-vector-algebra-s4 | 20 | Mock Maths Vector Algebra set 4 (not a PYQ) | draft |
| 133 | AAI ATC Maths — Limits and Derivatives Mock Set 1 of 4 | aai-je-atc-mock-limits-and-derivatives-s1 | 20 | Mock Maths Limits and Derivatives set 1 (not a PYQ) | draft |
| 134 | AAI ATC Maths — Limits and Derivatives Mock Set 2 of 4 | aai-je-atc-mock-limits-and-derivatives-s2 | 20 | Mock Maths Limits and Derivatives set 2 (not a PYQ) | draft |
| 135 | AAI ATC Maths — Limits and Derivatives Mock Set 3 of 4 | aai-je-atc-mock-limits-and-derivatives-s3 | 20 | Mock Maths Limits and Derivatives set 3 (not a PYQ) | draft |
| 136 | AAI ATC Maths — Limits and Derivatives Mock Set 4 of 4 | aai-je-atc-mock-limits-and-derivatives-s4 | 20 | Mock Maths Limits and Derivatives set 4 (not a PYQ) | draft |
| 137 | AAI ATC Maths — Integrals Indefinite and Definite Mock Set 1 of 4 | aai-je-atc-mock-integrals-indefinite-and-definite-s1 | 20 | Mock Maths Integrals Indefinite and Definite set 1 (not a PYQ) | draft |
| 138 | AAI ATC Maths — Integrals Indefinite and Definite Mock Set 2 of 4 | aai-je-atc-mock-integrals-indefinite-and-definite-s2 | 20 | Mock Maths Integrals Indefinite and Definite set 2 (not a PYQ) | draft |
| 139 | AAI ATC Maths — Integrals Indefinite and Definite Mock Set 3 of 4 | aai-je-atc-mock-integrals-indefinite-and-definite-s3 | 20 | Mock Maths Integrals Indefinite and Definite set 3 (not a PYQ) | draft |
| 140 | AAI ATC Maths — Integrals Indefinite and Definite Mock Set 4 of 4 | aai-je-atc-mock-integrals-indefinite-and-definite-s4 | 20 | Mock Maths Integrals Indefinite and Definite set 4 (not a PYQ) | draft |
| 141 | AAI ATC Maths — Determinants Mock Set 1 of 4 | aai-je-atc-mock-determinants-s1 | 20 | Mock Maths Determinants set 1 (not a PYQ) | draft |
| 142 | AAI ATC Maths — Determinants Mock Set 2 of 4 | aai-je-atc-mock-determinants-s2 | 20 | Mock Maths Determinants set 2 (not a PYQ) | draft |
| 143 | AAI ATC Maths — Determinants Mock Set 3 of 4 | aai-je-atc-mock-determinants-s3 | 20 | Mock Maths Determinants set 3 (not a PYQ) | draft |
| 144 | AAI ATC Maths — Determinants Mock Set 4 of 4 | aai-je-atc-mock-determinants-s4 | 20 | Mock Maths Determinants set 4 (not a PYQ) | draft |
| 145 | AAI ATC Maths — Matrices Mock Set 1 of 4 | aai-je-atc-mock-matrices-s1 | 20 | Mock Maths Matrices set 1 (not a PYQ) | draft |
| 146 | AAI ATC Maths — Matrices Mock Set 2 of 4 | aai-je-atc-mock-matrices-s2 | 20 | Mock Maths Matrices set 2 (not a PYQ) | draft |
| 147 | AAI ATC Maths — Matrices Mock Set 3 of 4 | aai-je-atc-mock-matrices-s3 | 20 | Mock Maths Matrices set 3 (not a PYQ) | draft |
| 148 | AAI ATC Maths — Matrices Mock Set 4 of 4 | aai-je-atc-mock-matrices-s4 | 20 | Mock Maths Matrices set 4 (not a PYQ) | draft |
| 149 | AAI ATC Maths — Sequence and Series Mock Set 1 of 4 | aai-je-atc-mock-sequence-and-series-s1 | 20 | Mock Maths Sequence and Series set 1 (not a PYQ) | draft |
| 150 | AAI ATC Maths — Sequence and Series Mock Set 2 of 4 | aai-je-atc-mock-sequence-and-series-s2 | 20 | Mock Maths Sequence and Series set 2 (not a PYQ) | draft |
| 151 | AAI ATC Maths — Sequence and Series Mock Set 3 of 4 | aai-je-atc-mock-sequence-and-series-s3 | 20 | Mock Maths Sequence and Series set 3 (not a PYQ) | draft |
| 152 | AAI ATC Maths — Sequence and Series Mock Set 4 of 4 | aai-je-atc-mock-sequence-and-series-s4 | 20 | Mock Maths Sequence and Series set 4 (not a PYQ) | draft |
| 153 | AAI ATC Maths — Complex Numbers and Quadratics Mock Set 1 of 4 | aai-je-atc-mock-complex-numbers-and-quadratics-s1 | 20 | Mock Maths Complex Numbers and Quadratics set 1 (not a PYQ) | draft |
| 154 | AAI ATC Maths — Complex Numbers and Quadratics Mock Set 2 of 4 | aai-je-atc-mock-complex-numbers-and-quadratics-s2 | 20 | Mock Maths Complex Numbers and Quadratics set 2 (not a PYQ) | draft |
| 155 | AAI ATC Maths — Complex Numbers and Quadratics Mock Set 3 of 4 | aai-je-atc-mock-complex-numbers-and-quadratics-s3 | 20 | Mock Maths Complex Numbers and Quadratics set 3 (not a PYQ) | draft |
| 156 | AAI ATC Maths — Complex Numbers and Quadratics Mock Set 4 of 4 | aai-je-atc-mock-complex-numbers-and-quadratics-s4 | 20 | Mock Maths Complex Numbers and Quadratics set 4 (not a PYQ) | draft |
| 157 | AAI ATC Maths — Straight Lines Mock Set 1 of 4 | aai-je-atc-mock-straight-lines-s1 | 20 | Mock Maths Straight Lines set 1 (not a PYQ) | draft |
| 158 | AAI ATC Maths — Straight Lines Mock Set 2 of 4 | aai-je-atc-mock-straight-lines-s2 | 20 | Mock Maths Straight Lines set 2 (not a PYQ) | draft |
| 159 | AAI ATC Maths — Straight Lines Mock Set 3 of 4 | aai-je-atc-mock-straight-lines-s3 | 20 | Mock Maths Straight Lines set 3 (not a PYQ) | draft |
| 160 | AAI ATC Maths — Straight Lines Mock Set 4 of 4 | aai-je-atc-mock-straight-lines-s4 | 20 | Mock Maths Straight Lines set 4 (not a PYQ) | draft |
| 161 | AAI ATC Maths — Sets Mock Set 1 of 4 | aai-je-atc-mock-sets-s1 | 20 | Mock Maths Sets set 1 (not a PYQ) | draft |
| 162 | AAI ATC Maths — Sets Mock Set 2 of 4 | aai-je-atc-mock-sets-s2 | 20 | Mock Maths Sets set 2 (not a PYQ) | draft |
| 163 | AAI ATC Maths — Sets Mock Set 3 of 4 | aai-je-atc-mock-sets-s3 | 20 | Mock Maths Sets set 3 (not a PYQ) | draft |
| 164 | AAI ATC Maths — Sets Mock Set 4 of 4 | aai-je-atc-mock-sets-s4 | 20 | Mock Maths Sets set 4 (not a PYQ) | draft |
| 165 | AAI ATC Maths — Permutations and Combinations Mock Set 1 of 4 | aai-je-atc-mock-permutations-and-combinations-s1 | 20 | Mock Maths Permutations and Combinations set 1 (not a PYQ) | draft |
| 166 | AAI ATC Maths — Permutations and Combinations Mock Set 2 of 4 | aai-je-atc-mock-permutations-and-combinations-s2 | 20 | Mock Maths Permutations and Combinations set 2 (not a PYQ) | draft |
| 167 | AAI ATC Maths — Permutations and Combinations Mock Set 3 of 4 | aai-je-atc-mock-permutations-and-combinations-s3 | 20 | Mock Maths Permutations and Combinations set 3 (not a PYQ) | draft |
| 168 | AAI ATC Maths — Permutations and Combinations Mock Set 4 of 4 | aai-je-atc-mock-permutations-and-combinations-s4 | 20 | Mock Maths Permutations and Combinations set 4 (not a PYQ) | draft |
| 169 | AAI ATC Maths — Linear Programming Mock Set 1 of 4 | aai-je-atc-mock-linear-programming-s1 | 20 | Mock Maths Linear Programming set 1 (not a PYQ) | draft |
| 170 | AAI ATC Maths — Linear Programming Mock Set 2 of 4 | aai-je-atc-mock-linear-programming-s2 | 20 | Mock Maths Linear Programming set 2 (not a PYQ) | draft |
| 171 | AAI ATC Maths — Linear Programming Mock Set 3 of 4 | aai-je-atc-mock-linear-programming-s3 | 20 | Mock Maths Linear Programming set 3 (not a PYQ) | draft |
| 172 | AAI ATC Maths — Linear Programming Mock Set 4 of 4 | aai-je-atc-mock-linear-programming-s4 | 20 | Mock Maths Linear Programming set 4 (not a PYQ) | draft |
| 173 | AAI ATC Maths — Linear Inequalities Mock Set 1 of 4 | aai-je-atc-mock-linear-inequalities-s1 | 20 | Mock Maths Linear Inequalities set 1 (not a PYQ) | draft |
| 174 | AAI ATC Maths — Linear Inequalities Mock Set 2 of 4 | aai-je-atc-mock-linear-inequalities-s2 | 20 | Mock Maths Linear Inequalities set 2 (not a PYQ) | draft |
| 175 | AAI ATC Maths — Linear Inequalities Mock Set 3 of 4 | aai-je-atc-mock-linear-inequalities-s3 | 20 | Mock Maths Linear Inequalities set 3 (not a PYQ) | draft |
| 176 | AAI ATC Maths — Linear Inequalities Mock Set 4 of 4 | aai-je-atc-mock-linear-inequalities-s4 | 20 | Mock Maths Linear Inequalities set 4 (not a PYQ) | draft |
| 177 | AAI ATC Maths — Statistics and Mathematical Reasoning Mock Set 1 of 4 | aai-je-atc-mock-statistics-and-mathematical-reasoning-s1 | 20 | Mock Maths Statistics and Mathematical Reasoning set 1 (not a PYQ) | - |
| 178 | AAI ATC Maths — Statistics and Mathematical Reasoning Mock Set 2 of 4 | aai-je-atc-mock-statistics-and-mathematical-reasoning-s2 | 20 | Mock Maths Statistics and Mathematical Reasoning set 2 (not a PYQ) | - |
| 179 | AAI ATC Maths — Statistics and Mathematical Reasoning Mock Set 3 of 4 | aai-je-atc-mock-statistics-and-mathematical-reasoning-s3 | 20 | Mock Maths Statistics and Mathematical Reasoning set 3 (not a PYQ) | - |
| 180 | AAI ATC Maths — Statistics and Mathematical Reasoning Mock Set 4 of 4 | aai-je-atc-mock-statistics-and-mathematical-reasoning-s4 | 20 | Mock Maths Statistics and Mathematical Reasoning set 4 (not a PYQ) | - |
| 181 | AAI ATC Maths — Continuity and Differentiability Mock Set 1 of 4 | aai-je-atc-mock-continuity-and-differentiability-s1 | 20 | Mock Maths Continuity and Differentiability set 1 (not a PYQ) | - |
| 182 | AAI ATC Maths — Continuity and Differentiability Mock Set 2 of 4 | aai-je-atc-mock-continuity-and-differentiability-s2 | 20 | Mock Maths Continuity and Differentiability set 2 (not a PYQ) | - |
| 183 | AAI ATC Maths — Continuity and Differentiability Mock Set 3 of 4 | aai-je-atc-mock-continuity-and-differentiability-s3 | 20 | Mock Maths Continuity and Differentiability set 3 (not a PYQ) | - |
| 184 | AAI ATC Maths — Continuity and Differentiability Mock Set 4 of 4 | aai-je-atc-mock-continuity-and-differentiability-s4 | 20 | Mock Maths Continuity and Differentiability set 4 (not a PYQ) | - |
| 185 | AAI ATC Maths — Application of Derivatives Mock Set 1 of 4 | aai-je-atc-mock-application-of-derivatives-s1 | 20 | Mock Maths Application of Derivatives set 1 (not a PYQ) | - |
| 186 | AAI ATC Maths — Application of Derivatives Mock Set 2 of 4 | aai-je-atc-mock-application-of-derivatives-s2 | 20 | Mock Maths Application of Derivatives set 2 (not a PYQ) | - |
| 187 | AAI ATC Maths — Application of Derivatives Mock Set 3 of 4 | aai-je-atc-mock-application-of-derivatives-s3 | 20 | Mock Maths Application of Derivatives set 3 (not a PYQ) | - |
| 188 | AAI ATC Maths — Application of Derivatives Mock Set 4 of 4 | aai-je-atc-mock-application-of-derivatives-s4 | 20 | Mock Maths Application of Derivatives set 4 (not a PYQ) | - |
| 189 | AAI ATC Maths — Application of Integrals Mock Set 1 of 4 | aai-je-atc-mock-application-of-integrals-s1 | 20 | Mock Maths Application of Integrals set 1 (not a PYQ) | - |
| 190 | AAI ATC Maths — Application of Integrals Mock Set 2 of 4 | aai-je-atc-mock-application-of-integrals-s2 | 20 | Mock Maths Application of Integrals set 2 (not a PYQ) | - |
| 191 | AAI ATC Maths — Application of Integrals Mock Set 3 of 4 | aai-je-atc-mock-application-of-integrals-s3 | 20 | Mock Maths Application of Integrals set 3 (not a PYQ) | - |
| 192 | AAI ATC Maths — Application of Integrals Mock Set 4 of 4 | aai-je-atc-mock-application-of-integrals-s4 | 20 | Mock Maths Application of Integrals set 4 (not a PYQ) | - |
| 193 | AAI ATC Maths — Differential Equations Mock Set 1 of 4 | aai-je-atc-mock-differential-equations-s1 | 20 | Mock Maths Differential Equations set 1 (not a PYQ) | - |
| 194 | AAI ATC Maths — Differential Equations Mock Set 2 of 4 | aai-je-atc-mock-differential-equations-s2 | 20 | Mock Maths Differential Equations set 2 (not a PYQ) | - |
| 195 | AAI ATC Maths — Differential Equations Mock Set 3 of 4 | aai-je-atc-mock-differential-equations-s3 | 20 | Mock Maths Differential Equations set 3 (not a PYQ) | - |
| 196 | AAI ATC Maths — Differential Equations Mock Set 4 of 4 | aai-je-atc-mock-differential-equations-s4 | 20 | Mock Maths Differential Equations set 4 (not a PYQ) | - |
| 197 | AAI ATC Maths — Conic Sections Mock Set 1 of 4 | aai-je-atc-mock-conic-sections-s1 | 20 | Mock Maths Conic Sections set 1 (not a PYQ) | - |
| 198 | AAI ATC Maths — Conic Sections Mock Set 2 of 4 | aai-je-atc-mock-conic-sections-s2 | 20 | Mock Maths Conic Sections set 2 (not a PYQ) | - |
| 199 | AAI ATC Maths — Conic Sections Mock Set 3 of 4 | aai-je-atc-mock-conic-sections-s3 | 20 | Mock Maths Conic Sections set 3 (not a PYQ) | - |
| 200 | AAI ATC Maths — Conic Sections Mock Set 4 of 4 | aai-je-atc-mock-conic-sections-s4 | 20 | Mock Maths Conic Sections set 4 (not a PYQ) | - |
| 201 | AAI ATC Maths — Intro to 3d Geometry Mock Set 1 of 4 | aai-je-atc-mock-intro-to-3d-geometry-s1 | 20 | Mock Maths Intro to 3d Geometry set 1 (not a PYQ) | - |
| 202 | AAI ATC Maths — Intro to 3d Geometry Mock Set 2 of 4 | aai-je-atc-mock-intro-to-3d-geometry-s2 | 20 | Mock Maths Intro to 3d Geometry set 2 (not a PYQ) | - |
| 203 | AAI ATC Maths — Intro to 3d Geometry Mock Set 3 of 4 | aai-je-atc-mock-intro-to-3d-geometry-s3 | 20 | Mock Maths Intro to 3d Geometry set 3 (not a PYQ) | - |
| 204 | AAI ATC Maths — Intro to 3d Geometry Mock Set 4 of 4 | aai-je-atc-mock-intro-to-3d-geometry-s4 | 20 | Mock Maths Intro to 3d Geometry set 4 (not a PYQ) | - |
| 205 | AAI ATC Maths — Inverse Trigonometric Functions Mock Set 1 of 4 | aai-je-atc-mock-inverse-trigonometric-functions-s1 | 20 | Mock Maths Inverse Trigonometric Functions set 1 (not a PYQ) | - |
| 206 | AAI ATC Maths — Inverse Trigonometric Functions Mock Set 2 of 4 | aai-je-atc-mock-inverse-trigonometric-functions-s2 | 20 | Mock Maths Inverse Trigonometric Functions set 2 (not a PYQ) | - |
| 207 | AAI ATC Maths — Inverse Trigonometric Functions Mock Set 3 of 4 | aai-je-atc-mock-inverse-trigonometric-functions-s3 | 20 | Mock Maths Inverse Trigonometric Functions set 3 (not a PYQ) | - |
| 208 | AAI ATC Maths — Inverse Trigonometric Functions Mock Set 4 of 4 | aai-je-atc-mock-inverse-trigonometric-functions-s4 | 20 | Mock Maths Inverse Trigonometric Functions set 4 (not a PYQ) | - |
| 209 | AAI ATC Maths — Binomial Theorem Mock Set 1 of 4 | aai-je-atc-mock-binomial-theorem-s1 | 20 | Mock Maths Binomial Theorem set 1 (not a PYQ) | - |
| 210 | AAI ATC Maths — Binomial Theorem Mock Set 2 of 4 | aai-je-atc-mock-binomial-theorem-s2 | 20 | Mock Maths Binomial Theorem set 2 (not a PYQ) | - |
| 211 | AAI ATC Maths — Binomial Theorem Mock Set 3 of 4 | aai-je-atc-mock-binomial-theorem-s3 | 20 | Mock Maths Binomial Theorem set 3 (not a PYQ) | - |
| 212 | AAI ATC Maths — Binomial Theorem Mock Set 4 of 4 | aai-je-atc-mock-binomial-theorem-s4 | 20 | Mock Maths Binomial Theorem set 4 (not a PYQ) | - |
| 213 | AAI ATC English — Vocabulary Synonyms Antonyms Idioms Mock Set 1 of 4 | aai-je-atc-mock-vocabulary-synonyms-antonyms-idioms-s1 | 20 | Mock English Vocabulary Synonyms Antonyms Idioms set 1 (not a PYQ) | - |
| 214 | AAI ATC English — Vocabulary Synonyms Antonyms Idioms Mock Set 2 of 4 | aai-je-atc-mock-vocabulary-synonyms-antonyms-idioms-s2 | 20 | Mock English Vocabulary Synonyms Antonyms Idioms set 2 (not a PYQ) | - |
| 215 | AAI ATC English — Vocabulary Synonyms Antonyms Idioms Mock Set 3 of 4 | aai-je-atc-mock-vocabulary-synonyms-antonyms-idioms-s3 | 20 | Mock English Vocabulary Synonyms Antonyms Idioms set 3 (not a PYQ) | - |
| 216 | AAI ATC English — Vocabulary Synonyms Antonyms Idioms Mock Set 4 of 4 | aai-je-atc-mock-vocabulary-synonyms-antonyms-idioms-s4 | 20 | Mock English Vocabulary Synonyms Antonyms Idioms set 4 (not a PYQ) | - |
| 217 | AAI ATC English — Grammar Tenses Articles and Prepositions Mock Set 1 of 4 | aai-je-atc-mock-grammar-tenses-articles-and-prepositions-s1 | 20 | Mock English Grammar Tenses Articles and Prepositions set 1 (not a PYQ) | - |
| 218 | AAI ATC English — Grammar Tenses Articles and Prepositions Mock Set 2 of 4 | aai-je-atc-mock-grammar-tenses-articles-and-prepositions-s2 | 20 | Mock English Grammar Tenses Articles and Prepositions set 2 (not a PYQ) | - |
| 219 | AAI ATC English — Grammar Tenses Articles and Prepositions Mock Set 3 of 4 | aai-je-atc-mock-grammar-tenses-articles-and-prepositions-s3 | 20 | Mock English Grammar Tenses Articles and Prepositions set 3 (not a PYQ) | - |
| 220 | AAI ATC English — Grammar Tenses Articles and Prepositions Mock Set 4 of 4 | aai-je-atc-mock-grammar-tenses-articles-and-prepositions-s4 | 20 | Mock English Grammar Tenses Articles and Prepositions set 4 (not a PYQ) | - |
| 221 | AAI ATC English — Error Detection Sentence Improvement Mock Set 1 of 4 | aai-je-atc-mock-error-detection-sentence-improvement-s1 | 20 | Mock English Error Detection Sentence Improvement set 1 (not a PYQ) | - |
| 222 | AAI ATC English — Error Detection Sentence Improvement Mock Set 2 of 4 | aai-je-atc-mock-error-detection-sentence-improvement-s2 | 20 | Mock English Error Detection Sentence Improvement set 2 (not a PYQ) | - |
| 223 | AAI ATC English — Error Detection Sentence Improvement Mock Set 3 of 4 | aai-je-atc-mock-error-detection-sentence-improvement-s3 | 20 | Mock English Error Detection Sentence Improvement set 3 (not a PYQ) | - |
| 224 | AAI ATC English — Error Detection Sentence Improvement Mock Set 4 of 4 | aai-je-atc-mock-error-detection-sentence-improvement-s4 | 20 | Mock English Error Detection Sentence Improvement set 4 (not a PYQ) | - |
| 225 | AAI ATC English — Reading Comprehension Cloze Test Mock Set 1 of 4 | aai-je-atc-mock-reading-comprehension-cloze-test-s1 | 20 | Mock English Reading Comprehension Cloze Test set 1 (not a PYQ) | - |
| 226 | AAI ATC English — Reading Comprehension Cloze Test Mock Set 2 of 4 | aai-je-atc-mock-reading-comprehension-cloze-test-s2 | 20 | Mock English Reading Comprehension Cloze Test set 2 (not a PYQ) | - |
| 227 | AAI ATC English — Reading Comprehension Cloze Test Mock Set 3 of 4 | aai-je-atc-mock-reading-comprehension-cloze-test-s3 | 20 | Mock English Reading Comprehension Cloze Test set 3 (not a PYQ) | - |
| 228 | AAI ATC English — Reading Comprehension Cloze Test Mock Set 4 of 4 | aai-je-atc-mock-reading-comprehension-cloze-test-s4 | 20 | Mock English Reading Comprehension Cloze Test set 4 (not a PYQ) | - |
| 229 | AAI ATC English — One Word Substitution and Spellings Mock Set 1 of 4 | aai-je-atc-mock-one-word-substitution-and-spellings-s1 | 20 | Mock English One Word Substitution and Spellings set 1 (not a PYQ) | - |
| 230 | AAI ATC English — One Word Substitution and Spellings Mock Set 2 of 4 | aai-je-atc-mock-one-word-substitution-and-spellings-s2 | 20 | Mock English One Word Substitution and Spellings set 2 (not a PYQ) | - |
| 231 | AAI ATC English — One Word Substitution and Spellings Mock Set 3 of 4 | aai-je-atc-mock-one-word-substitution-and-spellings-s3 | 20 | Mock English One Word Substitution and Spellings set 3 (not a PYQ) | - |
| 232 | AAI ATC English — One Word Substitution and Spellings Mock Set 4 of 4 | aai-je-atc-mock-one-word-substitution-and-spellings-s4 | 20 | Mock English One Word Substitution and Spellings set 4 (not a PYQ) | - |
| 233 | AAI ATC English — Para Jumbles Sentence Rearrangement Mock Set 1 of 4 | aai-je-atc-mock-para-jumbles-sentence-rearrangement-s1 | 20 | Mock English Para Jumbles Sentence Rearrangement set 1 (not a PYQ) | - |
| 234 | AAI ATC English — Para Jumbles Sentence Rearrangement Mock Set 2 of 4 | aai-je-atc-mock-para-jumbles-sentence-rearrangement-s2 | 20 | Mock English Para Jumbles Sentence Rearrangement set 2 (not a PYQ) | - |
| 235 | AAI ATC English — Para Jumbles Sentence Rearrangement Mock Set 3 of 4 | aai-je-atc-mock-para-jumbles-sentence-rearrangement-s3 | 20 | Mock English Para Jumbles Sentence Rearrangement set 3 (not a PYQ) | - |
| 236 | AAI ATC English — Para Jumbles Sentence Rearrangement Mock Set 4 of 4 | aai-je-atc-mock-para-jumbles-sentence-rearrangement-s4 | 20 | Mock English Para Jumbles Sentence Rearrangement set 4 (not a PYQ) | - |
| 237 | AAI ATC English — Active Passive Direct Indirect Mock Set 1 of 4 | aai-je-atc-mock-active-passive-direct-indirect-s1 | 20 | Mock English Active Passive Direct Indirect set 1 (not a PYQ) | - |
| 238 | AAI ATC English — Active Passive Direct Indirect Mock Set 2 of 4 | aai-je-atc-mock-active-passive-direct-indirect-s2 | 20 | Mock English Active Passive Direct Indirect set 2 (not a PYQ) | - |
| 239 | AAI ATC English — Active Passive Direct Indirect Mock Set 3 of 4 | aai-je-atc-mock-active-passive-direct-indirect-s3 | 20 | Mock English Active Passive Direct Indirect set 3 (not a PYQ) | - |
| 240 | AAI ATC English — Active Passive Direct Indirect Mock Set 4 of 4 | aai-je-atc-mock-active-passive-direct-indirect-s4 | 20 | Mock English Active Passive Direct Indirect set 4 (not a PYQ) | - |
| 241 | AAI ATC English — Fill in the Blanks Mock Set 1 of 4 | aai-je-atc-mock-fill-in-the-blanks-s1 | 20 | Mock English Fill in the Blanks set 1 (not a PYQ) | - |
| 242 | AAI ATC English — Fill in the Blanks Mock Set 2 of 4 | aai-je-atc-mock-fill-in-the-blanks-s2 | 20 | Mock English Fill in the Blanks set 2 (not a PYQ) | - |
| 243 | AAI ATC English — Fill in the Blanks Mock Set 3 of 4 | aai-je-atc-mock-fill-in-the-blanks-s3 | 20 | Mock English Fill in the Blanks set 3 (not a PYQ) | - |
| 244 | AAI ATC English — Fill in the Blanks Mock Set 4 of 4 | aai-je-atc-mock-fill-in-the-blanks-s4 | 20 | Mock English Fill in the Blanks set 4 (not a PYQ) | - |
| 245 | AAI ATC Reasoning — Alphanumeric and Number Series Mock Set 1 of 4 | aai-je-atc-mock-alphanumeric-and-number-series-s1 | 20 | Mock Reasoning Alphanumeric and Number Series set 1 (not a PYQ) | - |
| 246 | AAI ATC Reasoning — Alphanumeric and Number Series Mock Set 2 of 4 | aai-je-atc-mock-alphanumeric-and-number-series-s2 | 20 | Mock Reasoning Alphanumeric and Number Series set 2 (not a PYQ) | - |
| 247 | AAI ATC Reasoning — Alphanumeric and Number Series Mock Set 3 of 4 | aai-je-atc-mock-alphanumeric-and-number-series-s3 | 20 | Mock Reasoning Alphanumeric and Number Series set 3 (not a PYQ) | - |
| 248 | AAI ATC Reasoning — Alphanumeric and Number Series Mock Set 4 of 4 | aai-je-atc-mock-alphanumeric-and-number-series-s4 | 20 | Mock Reasoning Alphanumeric and Number Series set 4 (not a PYQ) | - |
| 249 | AAI ATC Reasoning — Seating Arrangement and Puzzles Mock Set 1 of 4 | aai-je-atc-mock-seating-arrangement-and-puzzles-s1 | 20 | Mock Reasoning Seating Arrangement and Puzzles set 1 (not a PYQ) | - |
| 250 | AAI ATC Reasoning — Seating Arrangement and Puzzles Mock Set 2 of 4 | aai-je-atc-mock-seating-arrangement-and-puzzles-s2 | 20 | Mock Reasoning Seating Arrangement and Puzzles set 2 (not a PYQ) | - |
| 251 | AAI ATC Reasoning — Seating Arrangement and Puzzles Mock Set 3 of 4 | aai-je-atc-mock-seating-arrangement-and-puzzles-s3 | 20 | Mock Reasoning Seating Arrangement and Puzzles set 3 (not a PYQ) | - |
| 252 | AAI ATC Reasoning — Seating Arrangement and Puzzles Mock Set 4 of 4 | aai-je-atc-mock-seating-arrangement-and-puzzles-s4 | 20 | Mock Reasoning Seating Arrangement and Puzzles set 4 (not a PYQ) | - |
| 253 | AAI ATC Reasoning — Mathematical Operations Mock Set 1 of 4 | aai-je-atc-mock-mathematical-operations-s1 | 20 | Mock Reasoning Mathematical Operations set 1 (not a PYQ) | - |
| 254 | AAI ATC Reasoning — Mathematical Operations Mock Set 2 of 4 | aai-je-atc-mock-mathematical-operations-s2 | 20 | Mock Reasoning Mathematical Operations set 2 (not a PYQ) | - |
| 255 | AAI ATC Reasoning — Mathematical Operations Mock Set 3 of 4 | aai-je-atc-mock-mathematical-operations-s3 | 20 | Mock Reasoning Mathematical Operations set 3 (not a PYQ) | - |
| 256 | AAI ATC Reasoning — Mathematical Operations Mock Set 4 of 4 | aai-je-atc-mock-mathematical-operations-s4 | 20 | Mock Reasoning Mathematical Operations set 4 (not a PYQ) | - |
| 257 | AAI ATC Reasoning — Coding Decoding Mock Set 1 of 4 | aai-je-atc-mock-coding-decoding-s1 | 20 | Mock Reasoning Coding Decoding set 1 (not a PYQ) | - |
| 258 | AAI ATC Reasoning — Coding Decoding Mock Set 2 of 4 | aai-je-atc-mock-coding-decoding-s2 | 20 | Mock Reasoning Coding Decoding set 2 (not a PYQ) | - |
| 259 | AAI ATC Reasoning — Coding Decoding Mock Set 3 of 4 | aai-je-atc-mock-coding-decoding-s3 | 20 | Mock Reasoning Coding Decoding set 3 (not a PYQ) | - |
| 260 | AAI ATC Reasoning — Coding Decoding Mock Set 4 of 4 | aai-je-atc-mock-coding-decoding-s4 | 20 | Mock Reasoning Coding Decoding set 4 (not a PYQ) | - |
| 261 | AAI ATC Reasoning — Analogy and Classification Mock Set 1 of 4 | aai-je-atc-mock-analogy-and-classification-s1 | 20 | Mock Reasoning Analogy and Classification set 1 (not a PYQ) | - |
| 262 | AAI ATC Reasoning — Analogy and Classification Mock Set 2 of 4 | aai-je-atc-mock-analogy-and-classification-s2 | 20 | Mock Reasoning Analogy and Classification set 2 (not a PYQ) | - |
| 263 | AAI ATC Reasoning — Analogy and Classification Mock Set 3 of 4 | aai-je-atc-mock-analogy-and-classification-s3 | 20 | Mock Reasoning Analogy and Classification set 3 (not a PYQ) | - |
| 264 | AAI ATC Reasoning — Analogy and Classification Mock Set 4 of 4 | aai-je-atc-mock-analogy-and-classification-s4 | 20 | Mock Reasoning Analogy and Classification set 4 (not a PYQ) | - |
| 265 | AAI ATC Reasoning — Blood Relations Mock Set 1 of 4 | aai-je-atc-mock-blood-relations-s1 | 20 | Mock Reasoning Blood Relations set 1 (not a PYQ) | - |
| 266 | AAI ATC Reasoning — Blood Relations Mock Set 2 of 4 | aai-je-atc-mock-blood-relations-s2 | 20 | Mock Reasoning Blood Relations set 2 (not a PYQ) | - |
| 267 | AAI ATC Reasoning — Blood Relations Mock Set 3 of 4 | aai-je-atc-mock-blood-relations-s3 | 20 | Mock Reasoning Blood Relations set 3 (not a PYQ) | - |
| 268 | AAI ATC Reasoning — Blood Relations Mock Set 4 of 4 | aai-je-atc-mock-blood-relations-s4 | 20 | Mock Reasoning Blood Relations set 4 (not a PYQ) | - |
| 269 | AAI ATC Reasoning — Syllogism Mock Set 1 of 4 | aai-je-atc-mock-syllogism-s1 | 20 | Mock Reasoning Syllogism set 1 (not a PYQ) | - |
| 270 | AAI ATC Reasoning — Syllogism Mock Set 2 of 4 | aai-je-atc-mock-syllogism-s2 | 20 | Mock Reasoning Syllogism set 2 (not a PYQ) | - |
| 271 | AAI ATC Reasoning — Syllogism Mock Set 3 of 4 | aai-je-atc-mock-syllogism-s3 | 20 | Mock Reasoning Syllogism set 3 (not a PYQ) | - |
| 272 | AAI ATC Reasoning — Syllogism Mock Set 4 of 4 | aai-je-atc-mock-syllogism-s4 | 20 | Mock Reasoning Syllogism set 4 (not a PYQ) | - |
| 273 | AAI ATC Reasoning — Order and Ranking Mock Set 1 of 4 | aai-je-atc-mock-order-and-ranking-s1 | 20 | Mock Reasoning Order and Ranking set 1 (not a PYQ) | - |
| 274 | AAI ATC Reasoning — Order and Ranking Mock Set 2 of 4 | aai-je-atc-mock-order-and-ranking-s2 | 20 | Mock Reasoning Order and Ranking set 2 (not a PYQ) | - |
| 275 | AAI ATC Reasoning — Order and Ranking Mock Set 3 of 4 | aai-je-atc-mock-order-and-ranking-s3 | 20 | Mock Reasoning Order and Ranking set 3 (not a PYQ) | - |
| 276 | AAI ATC Reasoning — Order and Ranking Mock Set 4 of 4 | aai-je-atc-mock-order-and-ranking-s4 | 20 | Mock Reasoning Order and Ranking set 4 (not a PYQ) | - |
| 277 | AAI ATC Reasoning — Distance and Directions Mock Set 1 of 4 | aai-je-atc-mock-distance-and-directions-s1 | 20 | Mock Reasoning Distance and Directions set 1 (not a PYQ) | - |
| 278 | AAI ATC Reasoning — Distance and Directions Mock Set 2 of 4 | aai-je-atc-mock-distance-and-directions-s2 | 20 | Mock Reasoning Distance and Directions set 2 (not a PYQ) | - |
| 279 | AAI ATC Reasoning — Distance and Directions Mock Set 3 of 4 | aai-je-atc-mock-distance-and-directions-s3 | 20 | Mock Reasoning Distance and Directions set 3 (not a PYQ) | - |
| 280 | AAI ATC Reasoning — Distance and Directions Mock Set 4 of 4 | aai-je-atc-mock-distance-and-directions-s4 | 20 | Mock Reasoning Distance and Directions set 4 (not a PYQ) | - |
| 281 | AAI ATC Reasoning — Statement Conclusions Non Verbal Mock Set 1 of 4 | aai-je-atc-mock-statement-conclusions-non-verbal-s1 | 20 | Mock Reasoning Statement Conclusions Non Verbal set 1 (not a PYQ) | - |
| 282 | AAI ATC Reasoning — Statement Conclusions Non Verbal Mock Set 2 of 4 | aai-je-atc-mock-statement-conclusions-non-verbal-s2 | 20 | Mock Reasoning Statement Conclusions Non Verbal set 2 (not a PYQ) | - |
| 283 | AAI ATC Reasoning — Statement Conclusions Non Verbal Mock Set 3 of 4 | aai-je-atc-mock-statement-conclusions-non-verbal-s3 | 20 | Mock Reasoning Statement Conclusions Non Verbal set 3 (not a PYQ) | - |
| 284 | AAI ATC Reasoning — Statement Conclusions Non Verbal Mock Set 4 of 4 | aai-je-atc-mock-statement-conclusions-non-verbal-s4 | 20 | Mock Reasoning Statement Conclusions Non Verbal set 4 (not a PYQ) | - |
| 285 | AAI ATC Reasoning — Clocks and Calendars Mock Set 1 of 4 | aai-je-atc-mock-clocks-and-calendars-s1 | 20 | Mock Reasoning Clocks and Calendars set 1 (not a PYQ) | - |
| 286 | AAI ATC Reasoning — Clocks and Calendars Mock Set 2 of 4 | aai-je-atc-mock-clocks-and-calendars-s2 | 20 | Mock Reasoning Clocks and Calendars set 2 (not a PYQ) | - |
| 287 | AAI ATC Reasoning — Clocks and Calendars Mock Set 3 of 4 | aai-je-atc-mock-clocks-and-calendars-s3 | 20 | Mock Reasoning Clocks and Calendars set 3 (not a PYQ) | - |
| 288 | AAI ATC Reasoning — Clocks and Calendars Mock Set 4 of 4 | aai-je-atc-mock-clocks-and-calendars-s4 | 20 | Mock Reasoning Clocks and Calendars set 4 (not a PYQ) | - |
| 289 | AAI ATC Reasoning — Venn Diagrams Mock Set 1 of 4 | aai-je-atc-mock-venn-diagrams-s1 | 20 | Mock Reasoning Venn Diagrams set 1 (not a PYQ) | - |
| 290 | AAI ATC Reasoning — Venn Diagrams Mock Set 2 of 4 | aai-je-atc-mock-venn-diagrams-s2 | 20 | Mock Reasoning Venn Diagrams set 2 (not a PYQ) | - |
| 291 | AAI ATC Reasoning — Venn Diagrams Mock Set 3 of 4 | aai-je-atc-mock-venn-diagrams-s3 | 20 | Mock Reasoning Venn Diagrams set 3 (not a PYQ) | - |
| 292 | AAI ATC Reasoning — Venn Diagrams Mock Set 4 of 4 | aai-je-atc-mock-venn-diagrams-s4 | 20 | Mock Reasoning Venn Diagrams set 4 (not a PYQ) | - |
| 293 | AAI ATC Quant — Profit Loss and Discount Mock Set 1 of 4 | aai-je-atc-mock-profit-loss-and-discount-s1 | 20 | Mock Quant Profit Loss and Discount set 1 (not a PYQ) | - |
| 294 | AAI ATC Quant — Profit Loss and Discount Mock Set 2 of 4 | aai-je-atc-mock-profit-loss-and-discount-s2 | 20 | Mock Quant Profit Loss and Discount set 2 (not a PYQ) | - |
| 295 | AAI ATC Quant — Profit Loss and Discount Mock Set 3 of 4 | aai-je-atc-mock-profit-loss-and-discount-s3 | 20 | Mock Quant Profit Loss and Discount set 3 (not a PYQ) | - |
| 296 | AAI ATC Quant — Profit Loss and Discount Mock Set 4 of 4 | aai-je-atc-mock-profit-loss-and-discount-s4 | 20 | Mock Quant Profit Loss and Discount set 4 (not a PYQ) | - |
| 297 | AAI ATC Quant — Number System and Simplification Mock Set 1 of 4 | aai-je-atc-mock-number-system-and-simplification-s1 | 20 | Mock Quant Number System and Simplification set 1 (not a PYQ) | - |
| 298 | AAI ATC Quant — Number System and Simplification Mock Set 2 of 4 | aai-je-atc-mock-number-system-and-simplification-s2 | 20 | Mock Quant Number System and Simplification set 2 (not a PYQ) | - |
| 299 | AAI ATC Quant — Number System and Simplification Mock Set 3 of 4 | aai-je-atc-mock-number-system-and-simplification-s3 | 20 | Mock Quant Number System and Simplification set 3 (not a PYQ) | - |
| 300 | AAI ATC Quant — Number System and Simplification Mock Set 4 of 4 | aai-je-atc-mock-number-system-and-simplification-s4 | 20 | Mock Quant Number System and Simplification set 4 (not a PYQ) | - |
| 301 | AAI ATC Quant — Area and Volume Mensuration Mock Set 1 of 4 | aai-je-atc-mock-area-and-volume-mensuration-s1 | 20 | Mock Quant Area and Volume Mensuration set 1 (not a PYQ) | - |
| 302 | AAI ATC Quant — Area and Volume Mensuration Mock Set 2 of 4 | aai-je-atc-mock-area-and-volume-mensuration-s2 | 20 | Mock Quant Area and Volume Mensuration set 2 (not a PYQ) | - |
| 303 | AAI ATC Quant — Area and Volume Mensuration Mock Set 3 of 4 | aai-je-atc-mock-area-and-volume-mensuration-s3 | 20 | Mock Quant Area and Volume Mensuration set 3 (not a PYQ) | - |
| 304 | AAI ATC Quant — Area and Volume Mensuration Mock Set 4 of 4 | aai-je-atc-mock-area-and-volume-mensuration-s4 | 20 | Mock Quant Area and Volume Mensuration set 4 (not a PYQ) | - |
| 305 | AAI ATC Quant — Time Speed and Distance Mock Set 1 of 4 | aai-je-atc-mock-time-speed-and-distance-s1 | 20 | Mock Quant Time Speed and Distance set 1 (not a PYQ) | - |
| 306 | AAI ATC Quant — Time Speed and Distance Mock Set 2 of 4 | aai-je-atc-mock-time-speed-and-distance-s2 | 20 | Mock Quant Time Speed and Distance set 2 (not a PYQ) | - |
| 307 | AAI ATC Quant — Time Speed and Distance Mock Set 3 of 4 | aai-je-atc-mock-time-speed-and-distance-s3 | 20 | Mock Quant Time Speed and Distance set 3 (not a PYQ) | - |
| 308 | AAI ATC Quant — Time Speed and Distance Mock Set 4 of 4 | aai-je-atc-mock-time-speed-and-distance-s4 | 20 | Mock Quant Time Speed and Distance set 4 (not a PYQ) | - |
| 309 | AAI ATC Quant — Simple and Compound Interest Mock Set 1 of 4 | aai-je-atc-mock-simple-and-compound-interest-s1 | 20 | Mock Quant Simple and Compound Interest set 1 (not a PYQ) | - |
| 310 | AAI ATC Quant — Simple and Compound Interest Mock Set 2 of 4 | aai-je-atc-mock-simple-and-compound-interest-s2 | 20 | Mock Quant Simple and Compound Interest set 2 (not a PYQ) | - |
| 311 | AAI ATC Quant — Simple and Compound Interest Mock Set 3 of 4 | aai-je-atc-mock-simple-and-compound-interest-s3 | 20 | Mock Quant Simple and Compound Interest set 3 (not a PYQ) | - |
| 312 | AAI ATC Quant — Simple and Compound Interest Mock Set 4 of 4 | aai-je-atc-mock-simple-and-compound-interest-s4 | 20 | Mock Quant Simple and Compound Interest set 4 (not a PYQ) | - |
| 313 | AAI ATC Quant — Ratio Proportion and Partnership Mock Set 1 of 4 | aai-je-atc-mock-ratio-proportion-and-partnership-s1 | 20 | Mock Quant Ratio Proportion and Partnership set 1 (not a PYQ) | - |
| 314 | AAI ATC Quant — Ratio Proportion and Partnership Mock Set 2 of 4 | aai-je-atc-mock-ratio-proportion-and-partnership-s2 | 20 | Mock Quant Ratio Proportion and Partnership set 2 (not a PYQ) | - |
| 315 | AAI ATC Quant — Ratio Proportion and Partnership Mock Set 3 of 4 | aai-je-atc-mock-ratio-proportion-and-partnership-s3 | 20 | Mock Quant Ratio Proportion and Partnership set 3 (not a PYQ) | - |
| 316 | AAI ATC Quant — Ratio Proportion and Partnership Mock Set 4 of 4 | aai-je-atc-mock-ratio-proportion-and-partnership-s4 | 20 | Mock Quant Ratio Proportion and Partnership set 4 (not a PYQ) | - |
| 317 | AAI ATC Quant — Percentage Mock Set 1 of 4 | aai-je-atc-mock-percentage-s1 | 20 | Mock Quant Percentage set 1 (not a PYQ) | - |
| 318 | AAI ATC Quant — Percentage Mock Set 2 of 4 | aai-je-atc-mock-percentage-s2 | 20 | Mock Quant Percentage set 2 (not a PYQ) | - |
| 319 | AAI ATC Quant — Percentage Mock Set 3 of 4 | aai-je-atc-mock-percentage-s3 | 20 | Mock Quant Percentage set 3 (not a PYQ) | - |
| 320 | AAI ATC Quant — Percentage Mock Set 4 of 4 | aai-je-atc-mock-percentage-s4 | 20 | Mock Quant Percentage set 4 (not a PYQ) | - |
| 321 | AAI ATC Quant — Time and Work Pipes Cisterns Mock Set 1 of 4 | aai-je-atc-mock-time-and-work-pipes-cisterns-s1 | 20 | Mock Quant Time and Work Pipes Cisterns set 1 (not a PYQ) | - |
| 322 | AAI ATC Quant — Time and Work Pipes Cisterns Mock Set 2 of 4 | aai-je-atc-mock-time-and-work-pipes-cisterns-s2 | 20 | Mock Quant Time and Work Pipes Cisterns set 2 (not a PYQ) | - |
| 323 | AAI ATC Quant — Time and Work Pipes Cisterns Mock Set 3 of 4 | aai-je-atc-mock-time-and-work-pipes-cisterns-s3 | 20 | Mock Quant Time and Work Pipes Cisterns set 3 (not a PYQ) | - |
| 324 | AAI ATC Quant — Time and Work Pipes Cisterns Mock Set 4 of 4 | aai-je-atc-mock-time-and-work-pipes-cisterns-s4 | 20 | Mock Quant Time and Work Pipes Cisterns set 4 (not a PYQ) | - |
| 325 | AAI ATC Quant — Average Mock Set 1 of 4 | aai-je-atc-mock-average-s1 | 20 | Mock Quant Average set 1 (not a PYQ) | - |
| 326 | AAI ATC Quant — Average Mock Set 2 of 4 | aai-je-atc-mock-average-s2 | 20 | Mock Quant Average set 2 (not a PYQ) | - |
| 327 | AAI ATC Quant — Average Mock Set 3 of 4 | aai-je-atc-mock-average-s3 | 20 | Mock Quant Average set 3 (not a PYQ) | - |
| 328 | AAI ATC Quant — Average Mock Set 4 of 4 | aai-je-atc-mock-average-s4 | 20 | Mock Quant Average set 4 (not a PYQ) | - |
| 329 | AAI ATC Quant — Data Interpretation Mock Set 1 of 4 | aai-je-atc-mock-data-interpretation-s1 | 20 | Mock Quant Data Interpretation set 1 (not a PYQ) | - |
| 330 | AAI ATC Quant — Data Interpretation Mock Set 2 of 4 | aai-je-atc-mock-data-interpretation-s2 | 20 | Mock Quant Data Interpretation set 2 (not a PYQ) | - |
| 331 | AAI ATC Quant — Data Interpretation Mock Set 3 of 4 | aai-je-atc-mock-data-interpretation-s3 | 20 | Mock Quant Data Interpretation set 3 (not a PYQ) | - |
| 332 | AAI ATC Quant — Data Interpretation Mock Set 4 of 4 | aai-je-atc-mock-data-interpretation-s4 | 20 | Mock Quant Data Interpretation set 4 (not a PYQ) | - |
| 333 | AAI ATC Quant — Mixture and Alligation Mock Set 1 of 4 | aai-je-atc-mock-mixture-and-alligation-s1 | 20 | Mock Quant Mixture and Alligation set 1 (not a PYQ) | - |
| 334 | AAI ATC Quant — Mixture and Alligation Mock Set 2 of 4 | aai-je-atc-mock-mixture-and-alligation-s2 | 20 | Mock Quant Mixture and Alligation set 2 (not a PYQ) | - |
| 335 | AAI ATC Quant — Mixture and Alligation Mock Set 3 of 4 | aai-je-atc-mock-mixture-and-alligation-s3 | 20 | Mock Quant Mixture and Alligation set 3 (not a PYQ) | - |
| 336 | AAI ATC Quant — Mixture and Alligation Mock Set 4 of 4 | aai-je-atc-mock-mixture-and-alligation-s4 | 20 | Mock Quant Mixture and Alligation set 4 (not a PYQ) | - |
| 337 | AAI ATC Quant — Problems On Ages Mock Set 1 of 4 | aai-je-atc-mock-problems-on-ages-s1 | 20 | Mock Quant Problems On Ages set 1 (not a PYQ) | - |
| 338 | AAI ATC Quant — Problems On Ages Mock Set 2 of 4 | aai-je-atc-mock-problems-on-ages-s2 | 20 | Mock Quant Problems On Ages set 2 (not a PYQ) | - |
| 339 | AAI ATC Quant — Problems On Ages Mock Set 3 of 4 | aai-je-atc-mock-problems-on-ages-s3 | 20 | Mock Quant Problems On Ages set 3 (not a PYQ) | - |
| 340 | AAI ATC Quant — Problems On Ages Mock Set 4 of 4 | aai-je-atc-mock-problems-on-ages-s4 | 20 | Mock Quant Problems On Ages set 4 (not a PYQ) | - |
| 341 | AAI ATC GK — Indian History Mock Set 1 of 4 | aai-je-atc-mock-indian-history-s1 | 20 | Mock GK Indian History set 1 (not a PYQ) | - |
| 342 | AAI ATC GK — Indian History Mock Set 2 of 4 | aai-je-atc-mock-indian-history-s2 | 20 | Mock GK Indian History set 2 (not a PYQ) | - |
| 343 | AAI ATC GK — Indian History Mock Set 3 of 4 | aai-je-atc-mock-indian-history-s3 | 20 | Mock GK Indian History set 3 (not a PYQ) | - |
| 344 | AAI ATC GK — Indian History Mock Set 4 of 4 | aai-je-atc-mock-indian-history-s4 | 20 | Mock GK Indian History set 4 (not a PYQ) | - |
| 345 | AAI ATC GK — Static Gk Mock Set 1 of 4 | aai-je-atc-mock-static-gk-s1 | 20 | Mock GK Static Gk set 1 (not a PYQ) | - |
| 346 | AAI ATC GK — Static Gk Mock Set 2 of 4 | aai-je-atc-mock-static-gk-s2 | 20 | Mock GK Static Gk set 2 (not a PYQ) | - |
| 347 | AAI ATC GK — Static Gk Mock Set 3 of 4 | aai-je-atc-mock-static-gk-s3 | 20 | Mock GK Static Gk set 3 (not a PYQ) | - |
| 348 | AAI ATC GK — Static Gk Mock Set 4 of 4 | aai-je-atc-mock-static-gk-s4 | 20 | Mock GK Static Gk set 4 (not a PYQ) | - |
| 349 | AAI ATC GK — Geography Mock Set 1 of 4 | aai-je-atc-mock-geography-s1 | 20 | Mock GK Geography set 1 (not a PYQ) | - |
| 350 | AAI ATC GK — Geography Mock Set 2 of 4 | aai-je-atc-mock-geography-s2 | 20 | Mock GK Geography set 2 (not a PYQ) | - |
| 351 | AAI ATC GK — Geography Mock Set 3 of 4 | aai-je-atc-mock-geography-s3 | 20 | Mock GK Geography set 3 (not a PYQ) | - |
| 352 | AAI ATC GK — Geography Mock Set 4 of 4 | aai-je-atc-mock-geography-s4 | 20 | Mock GK Geography set 4 (not a PYQ) | - |
| 353 | AAI ATC GK — Indian Polity Mock Set 1 of 4 | aai-je-atc-mock-indian-polity-s1 | 20 | Mock GK Indian Polity set 1 (not a PYQ) | - |
| 354 | AAI ATC GK — Indian Polity Mock Set 2 of 4 | aai-je-atc-mock-indian-polity-s2 | 20 | Mock GK Indian Polity set 2 (not a PYQ) | - |
| 355 | AAI ATC GK — Indian Polity Mock Set 3 of 4 | aai-je-atc-mock-indian-polity-s3 | 20 | Mock GK Indian Polity set 3 (not a PYQ) | - |
| 356 | AAI ATC GK — Indian Polity Mock Set 4 of 4 | aai-je-atc-mock-indian-polity-s4 | 20 | Mock GK Indian Polity set 4 (not a PYQ) | - |
| 357 | AAI ATC GK — Current Affairs Mock Set 1 of 4 | aai-je-atc-mock-current-affairs-s1 | 20 | Mock GK Current Affairs set 1 (not a PYQ) | - |
| 358 | AAI ATC GK — Current Affairs Mock Set 2 of 4 | aai-je-atc-mock-current-affairs-s2 | 20 | Mock GK Current Affairs set 2 (not a PYQ) | - |
| 359 | AAI ATC GK — Current Affairs Mock Set 3 of 4 | aai-je-atc-mock-current-affairs-s3 | 20 | Mock GK Current Affairs set 3 (not a PYQ) | - |
| 360 | AAI ATC GK — Current Affairs Mock Set 4 of 4 | aai-je-atc-mock-current-affairs-s4 | 20 | Mock GK Current Affairs set 4 (not a PYQ) | - |
| 361 | AAI ATC GK — Economy Mock Set 1 of 4 | aai-je-atc-mock-economy-s1 | 20 | Mock GK Economy set 1 (not a PYQ) | - |
| 362 | AAI ATC GK — Economy Mock Set 2 of 4 | aai-je-atc-mock-economy-s2 | 20 | Mock GK Economy set 2 (not a PYQ) | - |
| 363 | AAI ATC GK — Economy Mock Set 3 of 4 | aai-je-atc-mock-economy-s3 | 20 | Mock GK Economy set 3 (not a PYQ) | - |
| 364 | AAI ATC GK — Economy Mock Set 4 of 4 | aai-je-atc-mock-economy-s4 | 20 | Mock GK Economy set 4 (not a PYQ) | - |
| 365 | AAI ATC GK — General Science Mock Set 1 of 4 | aai-je-atc-mock-general-science-s1 | 20 | Mock GK General Science set 1 (not a PYQ) | - |
| 366 | AAI ATC GK — General Science Mock Set 2 of 4 | aai-je-atc-mock-general-science-s2 | 20 | Mock GK General Science set 2 (not a PYQ) | - |
| 367 | AAI ATC GK — General Science Mock Set 3 of 4 | aai-je-atc-mock-general-science-s3 | 20 | Mock GK General Science set 3 (not a PYQ) | - |
| 368 | AAI ATC GK — General Science Mock Set 4 of 4 | aai-je-atc-mock-general-science-s4 | 20 | Mock GK General Science set 4 (not a PYQ) | - |
| 369 | AAI ATC GK — Science and Technology Mock Set 1 of 4 | aai-je-atc-mock-science-and-technology-s1 | 20 | Mock GK Science and Technology set 1 (not a PYQ) | - |
| 370 | AAI ATC GK — Science and Technology Mock Set 2 of 4 | aai-je-atc-mock-science-and-technology-s2 | 20 | Mock GK Science and Technology set 2 (not a PYQ) | - |
| 371 | AAI ATC GK — Science and Technology Mock Set 3 of 4 | aai-je-atc-mock-science-and-technology-s3 | 20 | Mock GK Science and Technology set 3 (not a PYQ) | - |
| 372 | AAI ATC GK — Science and Technology Mock Set 4 of 4 | aai-je-atc-mock-science-and-technology-s4 | 20 | Mock GK Science and Technology set 4 (not a PYQ) | - |
| 373 | AAI ATC GK — Environment and Ecology Mock Set 1 of 4 | aai-je-atc-mock-environment-and-ecology-s1 | 20 | Mock GK Environment and Ecology set 1 (not a PYQ) | - |
| 374 | AAI ATC GK — Environment and Ecology Mock Set 2 of 4 | aai-je-atc-mock-environment-and-ecology-s2 | 20 | Mock GK Environment and Ecology set 2 (not a PYQ) | - |
| 375 | AAI ATC GK — Environment and Ecology Mock Set 3 of 4 | aai-je-atc-mock-environment-and-ecology-s3 | 20 | Mock GK Environment and Ecology set 3 (not a PYQ) | - |
| 376 | AAI ATC GK — Environment and Ecology Mock Set 4 of 4 | aai-je-atc-mock-environment-and-ecology-s4 | 20 | Mock GK Environment and Ecology set 4 (not a PYQ) | - |

## Rules that keep this table honest

- A `draft` row must have passed `check-pyq.mjs` with PROBLEMS empty, and `sql/verify.sql` with `problems` null.
- A mock set never carries a PYQ tag or a source: every item is new and pattern-based on the chapter only.
- A mock set is one chapter, 20 questions, 20 minutes, +1 / 0 (no negative marking).
- Coverage: every concept of the chapter appears across the 80 questions of its four sets (concept checklist in the subject prompt).
- Every row stays `is_published = false` until the owner publishes it from Admin Studio; then, and only then, `live`.
- Mock items must not copy stored PYQ content; the Supabase questions are read first and repeated stems are dropped.
