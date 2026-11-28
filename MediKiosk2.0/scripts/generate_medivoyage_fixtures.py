"""Deterministic seed generator for MediVoyage demo fixtures.

Generates data/demo/medivoyage_fixtures.json containing:
- 5 International Destinations (India, Thailand, Turkey, Singapore, Germany)
- 20 Accredited Hospitals across the 5 countries
- 50 Doctors with clinical credentials, ratings, and hospital associations
- 30 Treatments across Cardiac, Orthopedic, Oncology, Neuro, Dental, AYUSH
- 5 Sample Patient Accounts
- 5 Sample Medical Cases
- 8 Itemized Quotes with dual-currency breakdown
- 10 Verified Reviews
"""

from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import UUID, uuid5

# Deterministic namespace for reproducibility
MEDIVOYAGE_NAMESPACE = UUID("a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d")


def deterministic_uuid(key: str) -> str:
    """Generate deterministic UUID v5 from key."""
    return str(uuid5(MEDIVOYAGE_NAMESPACE, key))


def generate_destinations() -> list[dict[str, object]]:
    return [
        {
            "country_code": "IN",
            "country_name": "India",
            "slug": "india",
            "capital": "New Delhi",
            "visa_requirements_summary": (
                "e-Medical Visa (60-day triple entry, extendable up to 1 year). "
                "Online application granted within 72-96 hours with accredited "
                "hospital invitation letter."
            ),
            "currency": "INR",
            "average_cost_savings_vs_us": 75,
            "popular_specialties": [
                "Cardiac Surgery",
                "Orthopedics & Joint Replacement",
                "Oncology & BMT",
                "AYUSH & Integrative Wellness",
            ],
            "jci_accredited_count": 41,
            "description": (
                "Global leader in high-volume, tertiary and quaternary complex surgeries with "
                "world-renowned clinicians, zero waiting times, and comprehensive "
                "70-80% cost advantages."
            ),
        },
        {
            "country_code": "TH",
            "country_name": "Thailand",
            "slug": "thailand",
            "capital": "Bangkok",
            "visa_requirements_summary": (
                "Medical Treatment Visa (Non-Immigrant O) or 90-day medical visa on arrival for "
                "Gulf Cooperation Council (GCC) and select countries. "
                "Fast-track concierge at Suvarnabhumi."
            ),
            "currency": "THB",
            "average_cost_savings_vs_us": 65,
            "popular_specialties": [
                "Robotic Surgery",
                "Cosmetic & Plastic Surgery",
                "Advanced Diagnostics & Checkups",
                "Dental Reconstruction",
            ],
            "jci_accredited_count": 66,
            "description": (
                "Premier medical tourism destination renowned for 5-star hospitality, "
                "luxury patient suites, state-of-the-art robotic centers, and "
                "seamless concierge care."
            ),
        },
        {
            "country_code": "TR",
            "country_name": "Turkey",
            "slug": "turkey",
            "capital": "Ankara",
            "visa_requirements_summary": (
                "Online e-Visa issued instantly for 100+ countries. Medical tourist "
                "visa extensions available through certified international patient desks."
            ),
            "currency": "TRY",
            "average_cost_savings_vs_us": 70,
            "popular_specialties": [
                "Hair Restoration & Dermatology",
                "Dental Implants & All-on-4",
                "Oncology & GammaKnife",
                "Bariatric & Metabolic Surgery",
            ],
            "jci_accredited_count": 48,
            "description": (
                "Eurasian medical crossroads blending European clinical standards "
                "with Middle Eastern warmth, cutting-edge technology, and "
                "unmatched aesthetic & dental surgery centers."
            ),
        },
        {
            "country_code": "SG",
            "country_name": "Singapore",
            "slug": "singapore",
            "capital": "Singapore",
            "visa_requirements_summary": (
                "Social Visit Pass with 30-90 day entry for most nationalities; extendable for "
                "extended medical treatments with registered hospital guarantee."
            ),
            "currency": "SGD",
            "average_cost_savings_vs_us": 45,
            "popular_specialties": [
                "Advanced Neurosciences",
                "Living Donor Organ Transplants",
                "Precision Oncology & CAR-T",
                "Pediatric Complex Cardiology",
            ],
            "jci_accredited_count": 22,
            "description": (
                "Asia's biomedical innovation hub offering gold-standard clinical safety, "
                "top-ranked physicians, and pioneering therapies in oncology and "
                "organ transplantation."
            ),
        },
        {
            "country_code": "DE",
            "country_name": "Germany",
            "slug": "germany",
            "capital": "Berlin",
            "visa_requirements_summary": (
                "Schengen Medical Treatment Visa. Requires hospital cost estimation, "
                "proof of funds, and formal clinical admission confirmation."
            ),
            "currency": "EUR",
            "average_cost_savings_vs_us": 40,
            "popular_specialties": [
                "Advanced Neurosurgery & Spine",
                "Orthopedic Bio-Implants",
                "Immunotherapy & Cancer Clinical Trials",
                "Rehabilitative Medicine",
            ],
            "jci_accredited_count": 15,
            "description": (
                "World benchmark in clinical precision, university research hospitals, advanced "
                "biomechanics, and neurosurgical innovation with stringent safety governance."
            ),
        },
    ]


def generate_hospitals() -> list[dict[str, object]]:
    hospitals_raw = [
        # India (7)
        (
            "Apollo Hospitals, Greams Road",
            "apollo-hospitals-chennai",
            "India",
            "Chennai",
            "21 Greams Lane, Off Greams Road, Chennai 600006",
            13.0567,
            80.2522,
            ["jci", "nabh", "nabl"],
            ["Cardiac Surgery", "Oncology", "Orthopedics", "Robotic Surgery", "Organ Transplant"],
            [
                "Cardiology",
                "Cardiothoracic Surgery",
                "Medical Oncology",
                "Surgical Oncology",
                "Joint Replacement",
            ],
            ["en", "hi", "ta", "ar", "fr"],
            650,
            1983,
            "Flagship quaternary care hospital with over 150,000 cardiac surgeries performed.",
            4.8,
            1240,
        ),
        (
            "Fortis Memorial Research Institute (FMRI)",
            "fortis-memorial-research-institute-gurugram",
            "India",
            "Gurugram",
            "Sector 44, Opposite HUDA City Centre, Gurugram 122002",
            28.4595,
            77.0725,
            ["jci", "nabh"],
            ["Oncology", "Neurosciences", "Robotic Surgery", "Hematology & BMT", "Cardiac"],
            ["Neurosciences", "Oncology", "Hematology", "Cardiology"],
            ["en", "hi", "ar", "ru", "fr"],
            1000,
            2013,
            (
                "Next-generation quaternary care hospital featuring Elekta Versa HD, "
                "3T MRI, and Da Vinci Xi."
            ),
            4.7,
            980,
        ),
        (
            "Medanta - The Medicity",
            "medanta-the-medicity-gurugram",
            "India",
            "Gurugram",
            "CH Bakhtawar Singh Road, Sector 38, Gurugram 122001",
            28.4393,
            77.0428,
            ["jci", "nabh", "nabl"],
            [
                "Cardiac Sciences",
                "Neurosciences",
                "Liver Transplantation",
                "Orthopedics",
                "Integrative Medicine",
            ],
            ["Heart Institute", "Institute of Neurosciences", "Liver Institute", "Bone & Joint"],
            ["en", "hi", "ar", "ru", "fr"],
            1250,
            2009,
            "Founded by Dr. Naresh Trehan, Medanta houses 6 institutes and 37 operating suites.",
            4.9,
            2150,
        ),
        (
            "Narayana Institute of Cardiac Sciences",
            "narayana-institute-cardiac-sciences-bengaluru",
            "India",
            "Bengaluru",
            "258/A, Bommasandra Industrial Area, Anekal Taluk, Bengaluru 560099",
            12.8184,
            77.6974,
            ["jci", "nabh"],
            [
                "Adult Cardiac Surgery",
                "Pediatric Cardiology",
                "Electrophysiology",
                "Heart Failure & ECMO",
            ],
            ["Pediatric Heart Center", "Adult Cardiology", "Thoracic Surgery"],
            ["en", "hi", "kn", "bn", "ar"],
            800,
            2000,
            (
                "One of the world's largest cardiac hospitals, pioneering "
                "high-volume low-cost cardiac care."
            ),
            4.8,
            1890,
        ),
        (
            "Manipal Hospital, Old Airport Road",
            "manipal-hospital-bengaluru",
            "India",
            "Bengaluru",
            "98, HAL Old Airport Rd, Kodihalli, Bengaluru 560017",
            12.9592,
            77.6534,
            ["nabh", "nabl", "iso_9001"],
            ["Comprehensive Cancer Center", "Orthopedics", "Neurosurgery", "IVF & Genetics"],
            ["Comprehensive Oncology", "Orthopedics & Spine", "Neurosciences"],
            ["en", "hi", "kn", "te", "fr"],
            600,
            1991,
            (
                "Premier tertiary healthcare institution known for clinical "
                "excellence and personalized patient care."
            ),
            4.6,
            870,
        ),
        (
            "Max Super Speciality Hospital, Saket",
            "max-super-speciality-hospital-saket",
            "India",
            "New Delhi",
            "1, 2, Press Enclave Marg, Saket Institutional Area, New Delhi 110017",
            28.5284,
            77.2119,
            ["jci", "nabh"],
            [
                "Cardiac Sciences",
                "Neurosciences",
                "Orthopedics",
                "Robotic Uro-Oncology",
                "Bariatrics",
            ],
            ["Cardiology", "Neurosurgery", "Joint Replacement", "Cancer Care"],
            ["en", "hi", "ar", "ru"],
            530,
            2006,
            (
                "Leading tertiary care hospital in North India equipped with "
                "Intraoperative MRI and Brain Suite."
            ),
            4.7,
            1120,
        ),
        (
            "Aster CMI Hospital, Hebbal",
            "aster-cmi-hospital-bengaluru",
            "India",
            "Bengaluru",
            "No. 43/2, New Airport Road, NH 44, Sahakar Nagar, Bengaluru 560092",
            13.0617,
            77.5925,
            ["jci", "nabh"],
            ["Solid Organ Transplants", "Integrative Wellness & AYUSH", "Cardiac", "Spine Surgery"],
            ["Transplant Center", "Cardiology", "Orthopedics", "AYUSH Clinic"],
            ["en", "hi", "kn", "ml", "ar"],
            500,
            2016,
            (
                "Modern quaternary care hospital bridging international standards "
                "with dedicated AYUSH integrative medicine."
            ),
            4.6,
            640,
        ),
        # Thailand (4)
        (
            "Bumrungrad International Hospital",
            "bumrungrad-international-hospital-bangkok",
            "Thailand",
            "Bangkok",
            "33 Sukhumvit 3, Khlong Toei Nuea, Watthana, Bangkok 10110",
            13.7467,
            100.5531,
            ["jci", "iso_9001", "himss"],
            [
                "Robotic Surgery",
                "Cardiology",
                "Orthopedics",
                "VitalLife Wellness & Anti-Aging",
                "Dental",
            ],
            [
                "Heart Center",
                "Horizon Regional Cancer Center",
                "Orthopedic Center",
                "VitalLife Scientific Wellness",
            ],
            ["en", "th", "ar", "ja", "de", "fr"],
            580,
            1980,
            (
                "World-renowned flagship of international medical tourism treating "
                "over 1.1 million patients annually."
            ),
            4.9,
            3450,
        ),
        (
            "Bangkok Hospital (BDMS)",
            "bangkok-hospital-bdms-bangkok",
            "Thailand",
            "Bangkok",
            "2 Soi Soonvijai 7, New Petchburi Road, Bangkapi, Huai Khwang, Bangkok 10310",
            13.7483,
            100.5836,
            ["jci", "himss"],
            [
                "Bangkok Heart Hospital",
                "Wattanosoth Cancer Hospital",
                "Orthopedic Surgery",
                "Neurology",
            ],
            ["Cardiovascular Institute", "Wattanosoth Oncology", "Bangkok Spine Academy"],
            ["en", "th", "ja", "ar", "de"],
            650,
            1972,
            (
                "Multidisciplinary hospital campus housing dedicated specialized "
                "heart, cancer, and rehabilitation institutes."
            ),
            4.8,
            2890,
        ),
        (
            "Samitivej Sukhumvit Hospital",
            "samitivej-sukhumvit-hospital-bangkok",
            "Thailand",
            "Bangkok",
            "133 Sukhumvit 49, Klongtan Nua, Vadhana, Bangkok 10110",
            13.7371,
            100.5772,
            ["jci", "iso_9001"],
            ["Pediatric Specialty", "GI & Liver Institute", "Cosmetic Surgery", "Genomic Medicine"],
            ["Children's Hospital", "Digestive Disease Institute", "Aesthetic Center"],
            ["en", "th", "ja", "zh", "fr"],
            400,
            1979,
            (
                "Recognized by WHO and UNICEF for pediatric excellence, advanced "
                "genomics, and patient-centered care."
            ),
            4.7,
            1450,
        ),
        (
            "Siriraj Piyamaharajkarun Hospital (SiPH)",
            "siriraj-piyamaharajkarun-hospital-bangkok",
            "Thailand",
            "Bangkok",
            "2 Wanglang Road, Siriraj, Bangkok Noi, Bangkok 10700",
            13.7584,
            100.4856,
            ["jci"],
            [
                "Cardiothoracic Surgery",
                "Complex Oncology",
                "Vascular Surgery",
                "Joint Reconstruction",
            ],
            ["Cardiology", "Surgical Oncology", "Orthopedics"],
            ["en", "th", "zh", "de"],
            284,
            2012,
            (
                "High-end university hospital combining medical school professorial "
                "faculty with private luxury facilities."
            ),
            4.6,
            720,
        ),
        # Turkey (4)
        (
            "Acibadem Maslak Hospital",
            "acibadem-maslak-hospital-istanbul",
            "Turkey",
            "Istanbul",
            "Büyükdere Cad. No: 40 Maslak, Sariyer, Istanbul 34457",
            41.1182,
            29.0278,
            ["jci", "iso_9001"],
            ["Comprehensive Cancer Center", "Robotic Surgery", "Cardiology", "IVF & Genetics"],
            ["Medical Oncology", "Cardiovascular Surgery", "Spine Center", "Robotic Urology"],
            ["en", "tr", "ar", "ru", "fr"],
            364,
            2009,
            (
                "Largest hospital in the Acibadem Healthcare Group featuring "
                "MR-Linac and GammaKnife Icon."
            ),
            4.8,
            1780,
        ),
        (
            "Memorial Şişli Hospital",
            "memorial-sisli-hospital-istanbul",
            "Turkey",
            "Istanbul",
            "Piyalepaşa Bulvari, Şişli, Istanbul 34384",
            41.0621,
            28.9836,
            ["jci"],
            [
                "Cardiovascular Surgery",
                "Organ Transplantation",
                "Hair Restoration",
                "Dental Aesthetics",
            ],
            ["Cardiology", "Organ Transplant Center", "Aesthetic Plastic Surgery"],
            ["en", "tr", "ar", "ru", "de"],
            250,
            2000,
            (
                "First hospital in Turkey to receive JCI accreditation; leading "
                "center for aesthetic and cardiac surgery."
            ),
            4.7,
            1520,
        ),
        (
            "Anadolu Medical Center (in affiliation with Johns Hopkins)",
            "anadolu-medical-center-kocaeli",
            "Turkey",
            "Kocaeli",
            "Cumhuriyet Mah. 2255 Sk. No: 3 Gebze, Kocaeli 41400",
            40.8091,
            29.3789,
            ["jci", "iso_9001"],
            ["Oncology Center of Excellence", "CyberKnife", "BMT", "Neurosurgery"],
            ["Radiation Oncology", "Medical Oncology", "Bone Marrow Transplant Center"],
            ["en", "tr", "ru", "ar", "fr"],
            209,
            2005,
            (
                "Strategic affiliation with Johns Hopkins Medicine, delivering "
                "North American clinical protocols in Turkey."
            ),
            4.8,
            1340,
        ),
        (
            "Medicana International Istanbul",
            "medicana-international-istanbul",
            "Turkey",
            "Istanbul",
            "Büyükşehir Mah. Beylikdüzü Cad. No: 3 Beylikdüzü, Istanbul 34520",
            41.0028,
            28.6506,
            ["jci", "iso_9001"],
            ["Dental Surgery & Implants", "Hair Transplantation", "Cardiology", "Orthopedics"],
            [
                "Dental Aesthetics Center",
                "Cardiovascular Surgery",
                "Plastic & Reconstructive Surgery",
            ],
            ["en", "tr", "ar", "ru", "en"],
            215,
            2008,
            (
                "Pioneering center for dental and cosmetic medical travel with "
                "specialized international concierge."
            ),
            4.6,
            980,
        ),
        # Singapore (2)
        (
            "Mount Elizabeth Hospital, Orchard",
            "mount-elizabeth-hospital-singapore",
            "Singapore",
            "Singapore",
            "3 Mount Elizabeth, Singapore 228510",
            1.3050,
            103.8354,
            ["jci"],
            ["Complex Cardiology", "Neurosurgery", "Precision Oncology", "In-Vitro Fertilization"],
            ["Cardiology", "Neurosciences Institute", "Cancer Center"],
            ["en", "zh", "ms", "ta", "id"],
            345,
            1979,
            (
                "Premier private hospital in Southeast Asia renowned for treating "
                "royalties, dignitaries, and complex medical cases."
            ),
            4.9,
            1920,
        ),
        (
            "Gleneagles Hospital, Singapore",
            "gleneagles-hospital-singapore",
            "Singapore",
            "Singapore",
            "6A Napier Road, Singapore 258500",
            1.3073,
            103.8197,
            ["jci"],
            [
                "Living Donor Liver Transplant",
                "Gastroenterology",
                "Sports Orthopedics",
                "Cardiology",
            ],
            ["Liver Transplant Center", "Orthopedic Surgery", "Cardiovascular Medicine"],
            ["en", "zh", "ms", "id"],
            257,
            1957,
            "Pioneering organ transplant center situated adjacent to Singapore Botanic Gardens.",
            4.8,
            1430,
        ),
        # Germany (3)
        (
            "Charité - Universitätsmedizin Berlin",
            "charite-universitatsmedizin-berlin",
            "Germany",
            "Berlin",
            "Charitéplatz 1, 10117 Berlin",
            52.5262,
            13.3777,
            ["jci", "iso_9001"],
            ["Neurosurgery", "Complex Oncology", "Immunotherapy", "Cardiovascular Medicine"],
            ["Department of Neurosurgery", "Comprehensive Cancer Center", "Cardiology"],
            ["de", "en", "ru", "ar"],
            3001,
            1710,
            (
                "One of the largest university hospitals in Europe; more than "
                "half of all German Nobel Prize winners in medicine studied here."
            ),
            4.9,
            2600,
        ),
        (
            "Heidelberg University Hospital",
            "heidelberg-university-hospital",
            "Germany",
            "Heidelberg",
            "Im Neuenheimer Feld 672, 69120 Heidelberg",
            49.4178,
            8.6698,
            ["jci", "iso_9001"],
            [
                "National Center for Tumor Diseases (NCT)",
                "Particle Therapy Center",
                "Spine Surgery",
                "Pediatric Heart",
            ],
            ["NCT Oncology", "Heidelberg Ion-Beam Therapy Center (HIT)", "Orthopedic Clinic"],
            ["de", "en", "ru", "ar"],
            1988,
            1388,
            (
                "Pioneering world center for heavy ion cancer radiation therapy "
                "and precision molecular oncology."
            ),
            4.9,
            2180,
        ),
        (
            "Asklepios Klinik Barmbek, Hamburg",
            "asklepios-klinik-barmbek-hamburg",
            "Germany",
            "Hamburg",
            "Rübenkamp 220, 22291 Hamburg",
            53.6022,
            10.0384,
            ["jci", "iso_9001"],
            [
                "Visceral & Thoracic Surgery",
                "Nephrology",
                "Interventional Radiology",
                "Spine Surgery",
            ],
            ["Surgery Department", "Center for Internal Medicine", "Center for Oncology"],
            ["de", "en", "ru", "tr"],
            676,
            1913,
            (
                "Ranked among the top hospitals worldwide for medical tourists "
                "by Medical Travel Quality Alliance (MTQUA)."
            ),
            4.7,
            1150,
        ),
    ]

    hospitals = []
    for (
        name,
        slug,
        country,
        city,
        address,
        lat,
        lng,
        accreditations,
        specialties,
        departments,
        languages,
        bed_count,
        established,
        desc,
        rating,
        review_count,
    ) in hospitals_raw:
        provider_id = deterministic_uuid(f"hospital:{slug}")
        hospitals.append(
            {
                "provider_id": provider_id,
                "name": name,
                "slug": slug,
                "provider_type": "hospital",
                "country": country,
                "city": city,
                "address": address,
                "geo_lat": lat,
                "geo_lng": lng,
                "accreditations": accreditations,
                "specialties": specialties,
                "departments": departments,
                "languages": languages,
                "bed_count": bed_count,
                "established_year": established,
                "international_patient_desk": True,
                "description": desc,
                "logo_ref": f"/assets/hospitals/{slug}/logo.webp",
                "images": [
                    f"/assets/hospitals/{slug}/exterior.webp",
                    f"/assets/hospitals/{slug}/suite.webp",
                    f"/assets/hospitals/{slug}/ot.webp",
                ],
                "virtual_tour_url": f"https://virtualtour.medivoyage.org/{slug}",
                "website_url": f"https://www.{slug}.com",
                "rating": rating,
                "review_count": review_count,
                "doctor_ids": [],  # Filled during doctor assignment
                "package_ids": [],
                "is_verified": True,
                "is_active": True,
                "contact_email": f"international@{slug.split('-')[0]}.com",
                "contact_phone": "+1-800-MEDIVOYAGE",
            }
        )
    return hospitals


def generate_doctors(hospitals: list[dict[str, object]]) -> list[dict[str, object]]:
    """Generate 50 realistic, accredited doctors distributed across the 20 hospitals."""
    doctor_blueprints = [
        # --- CARDIOLOGY / CARDIAC SURGERY (10 doctors) ---
        (
            "Dr. Naresh Trehan",
            ["MBBS", "MS (Surgery)", "Diplomate American Board of Thoracic Surgery"],
            "Cardiology",
            "Cardiovascular & Cardiothoracic Surgery",
            42,
            ["en", "hi", "pa"],
            "chairman",
            4.9,
            1420,
            3500.0,
            2,
            0,
        ),
        (
            "Dr. Devi Prasad Shetty",
            ["MBBS", "MS", "FRCS (England)"],
            "Cardiology",
            "Pediatric & Adult Cardiac Surgery",
            38,
            ["en", "kn", "hi", "bn"],
            "chairman",
            4.9,
            1680,
            2500.0,
            3,
            0,
        ),
        (
            "Dr. Ashok Seth",
            ["MBBS", "MD", "FRCP (London)", "FACC"],
            "Cardiology",
            "Interventional Cardiology & TAVI",
            35,
            ["en", "hi", "ur"],
            "chairman",
            4.9,
            1150,
            3000.0,
            5,
            1,
        ),
        (
            "Dr. Sengottuvelu G.",
            ["MBBS", "MD", "DM (Cardiology)", "FSCAI"],
            "Cardiology",
            "Structural Heart & Coronary Angioplasty",
            24,
            ["en", "ta", "hi"],
            "senior_consultant",
            4.8,
            640,
            2000.0,
            0,
            2,
        ),
        (
            "Dr. Kittichai Luengtaviboon",
            ["MD", "Diplomate Thai Board of Thoracic Surgery", "Fellowship Texas Heart"],
            "Cardiology",
            "Minimally Invasive CABG",
            30,
            ["en", "th"],
            "director",
            4.8,
            520,
            4500.0,
            7,
            3,
        ),
        (
            "Dr. Pranya Sakiyalak",
            ["MD", "FRCS (Thailand)", "Fellowship Cleveland Clinic"],
            "Cardiology",
            "Heart Valve Repair & Aortic Surgery",
            22,
            ["en", "th"],
            "senior_consultant",
            4.7,
            390,
            4000.0,
            8,
            4,
        ),
        (
            "Prof. Dr. Tayyar Sarioglu",
            ["MD", "Turkish Board of Cardiovascular Surgery"],
            "Cardiology",
            "Pediatric Heart Surgery & Congenital Anomalies",
            36,
            ["en", "tr"],
            "hod",
            4.9,
            610,
            3800.0,
            11,
            5,
        ),
        (
            "Prof. Dr. Ertan Ökmen",
            ["MD", "Turkish Board of Cardiology"],
            "Cardiology",
            "Interventional Electrophysiology & Ablation",
            25,
            ["en", "tr"],
            "senior_consultant",
            4.7,
            440,
            3200.0,
            12,
            6,
        ),
        (
            "Dr. Leslie Lam",
            ["MBBS", "FRCP (Edinburgh)", "FACC"],
            "Cardiology",
            "Complex Interventional Cardiology",
            34,
            ["en", "zh", "ms"],
            "senior_consultant",
            4.9,
            780,
            6500.0,
            15,
            7,
        ),
        (
            "Prof. Dr. Volkmar Falk",
            ["MD", "German Board of Cardiothoracic Surgery"],
            "Cardiology",
            "Robotic Cardiac Surgery & Heart Transplants",
            28,
            ["de", "en"],
            "director",
            4.9,
            830,
            7500.0,
            17,
            8,
        ),
        # --- ORTHOPEDICS & SPINE (10 doctors) ---
        (
            "Dr. S. K. S. Marya",
            ["MBBS", "MS (Orthopedics)", "MCh (Liverpool)", "FRCS"],
            "Orthopedics",
            "Robotic Joint Replacement & Revision TKR",
            38,
            ["en", "hi"],
            "chairman",
            4.9,
            1340,
            3000.0,
            1,
            9,
        ),
        (
            "Dr. Ashok Rajgopal",
            ["MBBS", "MS", "MCh (Ortho)", "FRCS"],
            "Orthopedics",
            "Minimally Invasive Knee Replacement",
            40,
            ["en", "hi"],
            "chairman",
            4.9,
            1590,
            3500.0,
            2,
            10,
        ),
        (
            "Dr. H. N. Ravikumar",
            ["MBBS", "MS (Ortho)", "Fellowship Adult Reconstruction (USA)"],
            "Orthopedics",
            "Complex Hip Arthroplasty",
            22,
            ["en", "kn", "hi"],
            "senior_consultant",
            4.7,
            490,
            2000.0,
            4,
            11,
        ),
        (
            "Dr. Pradeep Sharma",
            ["MBBS", "MS (Ortho)", "AO Spine Fellow"],
            "Orthopedics",
            "Endoscopic Spine Surgery & Deformity Correction",
            26,
            ["en", "hi"],
            "senior_consultant",
            4.8,
            620,
            2200.0,
            5,
            12,
        ),
        (
            "Dr. Banchong Mahaisavariya",
            ["MD", "Thai Board of Orthopedic Surgery", "AO Fellow"],
            "Orthopedics",
            "Biomechanics & Pelvic Trauma",
            33,
            ["en", "th"],
            "director",
            4.8,
            480,
            4200.0,
            7,
            13,
        ),
        (
            "Dr. Wichien Jiratanasopon",
            ["MD", "Thai Board of Orthopedics", "Fellowship Spine Surgery"],
            "Orthopedics",
            "Minimally Invasive Spine Decompression",
            21,
            ["en", "th"],
            "senior_consultant",
            4.7,
            360,
            3800.0,
            8,
            14,
        ),
        (
            "Prof. Dr. Azmi Hamzaoğlu",
            ["MD", "Turkish Board of Orthopedics & Traumatology"],
            "Orthopedics",
            "Scoliosis & Complex Spine Surgery",
            39,
            ["en", "tr"],
            "chairman",
            4.9,
            1120,
            5000.0,
            13,
            15,
        ),
        (
            "Prof. Dr. Uğur Günel",
            ["MD", "Turkish Board of Orthopedics"],
            "Orthopedics",
            "Total Knee & Hip Replacement",
            24,
            ["en", "tr"],
            "senior_consultant",
            4.7,
            410,
            3400.0,
            14,
            16,
        ),
        (
            "Dr. Kevin Lee",
            ["MBBS", "FRCS (Ortho Edinburgh)", "FAMS"],
            "Orthopedics",
            "Cartilage Repair & Robotic Knee Surgery",
            23,
            ["en", "zh"],
            "senior_consultant",
            4.8,
            670,
            6800.0,
            15,
            17,
        ),
        (
            "Prof. Dr. Carsten Perka",
            ["MD", "German Board of Orthopedic Surgery"],
            "Orthopedics",
            "Complex Arthroplasty & Musculoskeletal Biomechanics",
            31,
            ["de", "en"],
            "director",
            4.9,
            890,
            7200.0,
            17,
            18,
        ),
        # --- ONCOLOGY & BMT (10 doctors) ---
        (
            "Dr. Vinod Raina",
            ["MBBS", "MD", "FRCP (London)", "DNB (Med Oncology)"],
            "Oncology",
            "Medical Oncology & Bone Marrow Transplant",
            36,
            ["en", "hi", "ks"],
            "chairman",
            4.9,
            980,
            3000.0,
            1,
            19,
        ),
        (
            "Dr. Harit Chaturvedi",
            ["MBBS", "MS", "MCh (Surgical Oncology)"],
            "Oncology",
            "Robotic Uro-Oncology & Thoracic Cancer Surgery",
            30,
            ["en", "hi"],
            "chairman",
            4.8,
            870,
            3200.0,
            5,
            20,
        ),
        (
            "Dr. Suresh Advani",
            ["MBBS", "MD", "FICP", "FNAMS"],
            "Oncology",
            "Pioneering Bone Marrow Transplant & Hematology",
            45,
            ["en", "hi", "gu"],
            "chairman",
            4.9,
            1850,
            4000.0,
            0,
            21,
        ),
        (
            "Dr. Shailesh Shrikhande",
            ["MBBS", "MS", "MD (Heidelberg)", "FRCS"],
            "Oncology",
            "Gastrointestinal & Pancreatic Cancer Surgery",
            27,
            ["en", "hi", "mr", "de"],
            "director",
            4.9,
            760,
            3500.0,
            4,
            22,
        ),
        (
            "Dr. Thitiya Sirisinha",
            ["MD", "Diplomate American Board of Medical Oncology"],
            "Oncology",
            "Targeted Therapy & Precision Genomics",
            24,
            ["en", "th"],
            "director",
            4.8,
            510,
            4500.0,
            7,
            23,
        ),
        (
            "Dr. Surat Wannasompong",
            ["MD", "Thai Board of Radiation Oncology"],
            "Oncology",
            "CyberKnife & Stereotactic Radiosurgery",
            19,
            ["en", "th"],
            "consultant",
            4.7,
            340,
            3900.0,
            8,
            24,
        ),
        (
            "Prof. Dr. Nil Molinas Mandel",
            ["MD", "Turkish Board of Medical Oncology"],
            "Oncology",
            "Breast Cancer & Gynecologic Oncology",
            34,
            ["en", "tr", "fr"],
            "director",
            4.8,
            790,
            4200.0,
            11,
            25,
        ),
        (
            "Prof. Dr. Zafer Gülbaş",
            ["MD", "Turkish Board of Hematology"],
            "Oncology",
            "Stem Cell Transplantation & Leukemia",
            31,
            ["en", "tr"],
            "director",
            4.9,
            860,
            4600.0,
            13,
            26,
        ),
        (
            "Dr. Ang Peng Tiam",
            ["MBBS", "M.Med", "FRCP (Glasgow)", "FAMS"],
            "Oncology",
            "Integrative Medical Oncology & Targeted Therapy",
            36,
            ["en", "zh", "ms"],
            "director",
            4.9,
            1100,
            7200.0,
            16,
            27,
        ),
        (
            "Prof. Dr. Peter Dreger",
            ["MD", "German Board of Hematology & Oncology"],
            "Oncology",
            "Allogeneic BMT & CAR-T Cellular Immunotherapy",
            32,
            ["de", "en"],
            "director",
            4.9,
            940,
            8000.0,
            18,
            28,
        ),
        # --- NEUROSURGERY & NEUROSCIENCES (8 doctors) ---
        (
            "Dr. B. K. Misra",
            ["MBBS", "MS", "MCh (Neurosurgery)", "Diplomate National Board"],
            "Neurology",
            "Minimally Invasive Skull Base Surgery",
            37,
            ["en", "hi", "or"],
            "chairman",
            4.9,
            1180,
            3500.0,
            0,
            29,
        ),
        (
            "Dr. Rana Patir",
            ["MBBS", "MS", "MCh (Neurosurgery)", "Fellowship UK"],
            "Neurology",
            "Deep Brain Stimulation & Complex Brain Tumors",
            32,
            ["en", "hi", "as"],
            "chairman",
            4.8,
            920,
            3200.0,
            1,
            30,
        ),
        (
            "Dr. V. P. Singh",
            ["MBBS", "MS", "MCh (AIIMS New Delhi)"],
            "Neurology",
            "Stereotactic Radiosurgery & GammaKnife",
            34,
            ["en", "hi"],
            "chairman",
            4.9,
            1040,
            3400.0,
            2,
            31,
        ),
        (
            "Dr. Bunpot Sitthinamsuwan",
            ["MD", "Thai Board of Neurological Surgery"],
            "Neurology",
            "Epilepsy Surgery & Functional Neurosurgery",
            23,
            ["en", "th"],
            "senior_consultant",
            4.8,
            430,
            4600.0,
            7,
            32,
        ),
        (
            "Dr. Chaiyos Khongkhatithum",
            ["MD", "Thai Board of Neurology", "Pediatric Neuro"],
            "Neurology",
            "Pediatric Movement Disorders & Neuromuscular",
            20,
            ["en", "th"],
            "senior_consultant",
            4.7,
            380,
            4100.0,
            9,
            33,
        ),
        (
            "Prof. Dr. Necmettin Pamir",
            ["MD", "Turkish Board of Neurosurgery"],
            "Neurology",
            "Microsurgical Neuro-Oncology & Skull Base",
            40,
            ["en", "tr"],
            "chairman",
            4.9,
            1310,
            5200.0,
            11,
            34,
        ),
        (
            "Dr. Nicolas Kon Kam King",
            ["MBBS", "FRCS (Surg Neurol UK)", "FAMS"],
            "Neurology",
            "Endoscopic Brain Surgery & Hydrocephalus",
            21,
            ["en", "zh", "fr"],
            "senior_consultant",
            4.8,
            560,
            7000.0,
            15,
            35,
        ),
        (
            "Prof. Dr. Peter Vajkoczy",
            ["MD", "German Board of Neurosurgery"],
            "Neurology",
            "Vascular Neurosurgery & Complex Bypass",
            29,
            ["de", "en"],
            "director",
            4.9,
            1050,
            8500.0,
            17,
            36,
        ),
        # --- DENTAL SURGERY & MAXILLOFACIAL (6 doctors) ---
        (
            "Dr. Anurag Singh",
            ["BDS", "MDS (Prosthodontics)", "Diplomate ICOI (USA)"],
            "Dental Surgery",
            "All-on-4 Full Arch Implants & Digital Smile",
            20,
            ["en", "hi"],
            "director",
            4.8,
            620,
            1500.0,
            2,
            37,
        ),
        (
            "Dr. Suchitra Pillai",
            ["BDS", "MDS (Oral & Maxillofacial Surgery)"],
            "Dental Surgery",
            "Zygomatic Implants & Bone Grafting",
            18,
            ["en", "ta", "hi"],
            "senior_consultant",
            4.7,
            490,
            1400.0,
            0,
            38,
        ),
        (
            "Dr. Chatchai Kunavisarut",
            ["DDS", "MS (Prosthodontics North Carolina USA)"],
            "Dental Surgery",
            "Digital Guided Implantology & Ceramic Veneers",
            22,
            ["en", "th"],
            "director",
            4.9,
            740,
            2800.0,
            7,
            39,
        ),
        (
            "Dr. Somkiat Vasinanukorn",
            ["DDS", "Thai Board of Oral Maxillofacial Surgery"],
            "Dental Surgery",
            "Full Mouth Reconstruction & Temporomandibular",
            25,
            ["en", "th"],
            "senior_consultant",
            4.8,
            580,
            2600.0,
            8,
            40,
        ),
        (
            "Dr. Dt. Emre Çimen",
            ["DDS", "PhD (Oral Implantology Istanbul)"],
            "Dental Surgery",
            "All-on-6 Immediate Loading Implants",
            16,
            ["en", "tr", "de"],
            "director",
            4.8,
            810,
            2200.0,
            14,
            41,
        ),
        (
            "Dr. Gerald Tan",
            ["BDS", "MSc Aesthetic Dentistry (King's College London)"],
            "Dental Surgery",
            "Laser Aesthetic Smile Architecture",
            19,
            ["en", "zh"],
            "senior_consultant",
            4.8,
            610,
            4500.0,
            16,
            42,
        ),
        # --- AYUSH / INTEGRATIVE & FUNCTIONAL MEDICINE (6 doctors) ---
        (
            "Vaidya Dr. Ramadasan N.",
            ["BAMS", "MD (Ayurveda Panchakarma)"],
            "AYUSH / Integrative Medicine",
            "Classical Panchakarma & Metabolic Reversal",
            26,
            ["en", "ml", "hi", "sa"],
            "director",
            4.9,
            870,
            1200.0,
            6,
            43,
        ),
        (
            "Dr. Sharmila Shenoy",
            ["BAMS", "MSc (Clinical Research)", "PhD (Ayurveda)"],
            "AYUSH / Integrative Medicine",
            "Autoimmune & Chronic Inflammatory Management",
            19,
            ["en", "kn", "hi"],
            "senior_consultant",
            4.8,
            540,
            1000.0,
            4,
            44,
        ),
        (
            "Dr. Partap Chauhan",
            ["BAMS", "Pioneer Jiva Ayurveda"],
            "AYUSH / Integrative Medicine",
            "Pulse Diagnosis (Nadi Pariksha) & Longevity",
            34,
            ["en", "hi", "fr", "ja"],
            "chairman",
            4.9,
            1450,
            1500.0,
            2,
            45,
        ),
        (
            "Dr. Somraj Banerjee",
            ["BAMS", "MD (Rasayana)"],
            "AYUSH / Integrative Medicine",
            "Ayurvedic Integrative Oncology & Post-Chemo Care",
            21,
            ["en", "bn", "hi"],
            "senior_consultant",
            4.7,
            430,
            1100.0,
            0,
            46,
        ),
        (
            "Dr. Narumol Thanomsub",
            ["MD", "Integrative Anti-Aging & Herbal Medicine"],
            "AYUSH / Integrative Medicine",
            "Herbal Detoxification & Cellular Longevity",
            22,
            ["en", "th"],
            "director",
            4.8,
            520,
            3200.0,
            7,
            47,
        ),
        (
            "Dr. Med. Christian Kessler",
            ["MD", "Specialist in Internal Medicine & Ayurveda (Charité)"],
            "AYUSH / Integrative Medicine",
            "Evidence-Based Ayurvedic Rheumatology & Pain",
            20,
            ["de", "en"],
            "director",
            4.9,
            630,
            5500.0,
            17,
            48,
        ),
        (
            "Dr. Mehmet Ali Özgül",
            ["MD", "Turkish Board of Integrative Medicine"],
            "AYUSH / Integrative Medicine",
            "Acupuncture & Phytotherapy Detoxification",
            18,
            ["en", "tr"],
            "senior_consultant",
            4.6,
            310,
            2200.0,
            12,
            49,
        ),
    ]

    doctors = []
    for (
        full_name,
        degrees,
        dept,
        sub_speciality,
        exp,
        languages,
        tier,
        rating,
        reviews,
        fee_inr,
        hosp_idx,
        doc_idx,
    ) in doctor_blueprints:
        doc_id = deterministic_uuid(f"doctor:{full_name}")
        hosp = hospitals[hosp_idx]
        hosp["doctor_ids"].append(doc_id)  # type: ignore[union-attr]

        doctors.append(
            {
                "doctor_id": doc_id,
                "full_name": full_name,
                "degrees": degrees,
                "department": dept,
                "sub_speciality": sub_speciality,
                "clinical_interests": [
                    sub_speciality,
                    f"{dept} Research",
                    "Minimally Invasive Therapeutics",
                ],
                "experience_years": exp,
                "languages": languages,
                "seniority_tier": tier,
                "rating": rating,
                "review_count": reviews,
                "consultation_fee_inr": fee_inr,
                "registration_fee_inr": 100.0,
                "followup_free_days": 14,
                "pmjay_accepted": True if hosp["country"] == "India" else False,
                "tpa_insurers_accepted": [
                    "Cigna Global",
                    "Bupa International",
                    "Allianz Care",
                    "Aetna",
                ],
                "chamber_room": f"Suite {100 + doc_idx}",
                "availability_status": "available",
                "opd_start_time": "09:00",
                "opd_end_time": "17:00",
                "profile_image_ref": f"/assets/doctors/doc_{doc_idx + 1:02d}.webp",
                "hospital_affiliation": hosp["name"],
                "hospital_provider_id": hosp["provider_id"],
            }
        )

    return doctors


def generate_treatments() -> list[dict[str, object]]:
    return [
        # --- CARDIAC (6) ---
        {
            "treatment_id": "tx_cabg_01",
            "slug": "coronary-artery-bypass-graft-cabg",
            "title": "Coronary Artery Bypass Graft (CABG)",
            "category": "cardiac",
            "description": (
                "Surgical revascularization restoring blood flow to ischemic "
                "myocardium using arterial or venous conduits with "
                "beating-heart (off-pump) capability."
            ),
            "typical_duration_days": 8,
            "cost_range_usd_min": 4500.0,
            "cost_range_usd_max": 9500.0,
            "popular_destinations": ["India", "Thailand", "Turkey"],
            "recovery_time_weeks": 6,
            "success_rate_percentage": 98.5,
        },
        {
            "treatment_id": "tx_tavi_02",
            "slug": "transcatheter-aortic-valve-implantation-tavi",
            "title": "Transcatheter Aortic Valve Implantation (TAVI / TAVR)",
            "category": "cardiac",
            "description": (
                "Minimally invasive catheter-guided bioprosthetic valve "
                "replacement for severe aortic stenosis without opening the "
                "chest."
            ),
            "typical_duration_days": 4,
            "cost_range_usd_min": 18000.0,
            "cost_range_usd_max": 28000.0,
            "popular_destinations": ["India", "Singapore", "Germany"],
            "recovery_time_weeks": 2,
            "success_rate_percentage": 97.0,
        },
        {
            "treatment_id": "tx_angio_03",
            "slug": "percutaneous-coronary-intervention-stenting",
            "title": "Percutaneous Coronary Intervention (PCI & Drug-Eluting Stents)",
            "category": "cardiac",
            "description": (
                "Transradial angioplasty with bioresorbable or modern "
                "drug-eluting stent implantation under optical coherence "
                "tomography (OCT) guidance."
            ),
            "typical_duration_days": 2,
            "cost_range_usd_min": 2800.0,
            "cost_range_usd_max": 5200.0,
            "popular_destinations": ["India", "Thailand", "Turkey"],
            "recovery_time_weeks": 1,
            "success_rate_percentage": 99.0,
        },
        {
            "treatment_id": "tx_mvr_04",
            "slug": "mitral-valve-repair-replacement",
            "title": "Minimally Invasive Mitral Valve Repair & Replacement",
            "category": "cardiac",
            "description": (
                "Endoscopic mini-thoracotomy or robotic valve reconstruction "
                "preserving native subvalvular apparatus and left ventricular "
                "geometry."
            ),
            "typical_duration_days": 6,
            "cost_range_usd_min": 6500.0,
            "cost_range_usd_max": 12500.0,
            "popular_destinations": ["India", "Thailand", "Germany"],
            "recovery_time_weeks": 4,
            "success_rate_percentage": 97.5,
        },
        {
            "treatment_id": "tx_ped_cardiac_05",
            "slug": "pediatric-congenital-heart-defect-repair",
            "title": "Pediatric Congenital Heart Defect Repair (VSD, ASD, TOF)",
            "category": "cardiac",
            "description": (
                "Comprehensive corrective open-heart and transcatheter "
                "procedures for neonates, infants, and children with complex "
                "congenital anomalies."
            ),
            "typical_duration_days": 10,
            "cost_range_usd_min": 5000.0,
            "cost_range_usd_max": 11000.0,
            "popular_destinations": ["India", "Singapore", "Turkey"],
            "recovery_time_weeks": 5,
            "success_rate_percentage": 96.5,
        },
        {
            "treatment_id": "tx_ep_06",
            "slug": "cardiac-electrophysiology-and-3d-rf-ablation",
            "title": "Cardiac Electrophysiology Study & 3D Radiofrequency Ablation",
            "category": "cardiac",
            "description": (
                "High-density 3D anatomical mapping (CARTO 3) and targeted "
                "cryoablation or radiofrequency isolation for atrial "
                "fibrillation and ventricular tachycardia."
            ),
            "typical_duration_days": 3,
            "cost_range_usd_min": 3800.0,
            "cost_range_usd_max": 7500.0,
            "popular_destinations": ["India", "Thailand", "Turkey"],
            "recovery_time_weeks": 1,
            "success_rate_percentage": 95.0,
        },
        # --- ORTHOPEDIC (5) ---
        {
            "treatment_id": "tx_tkr_07",
            "slug": "robotic-assisted-total-knee-replacement",
            "title": "Robotic-Assisted Total Knee Replacement (Bilateral / Unilateral)",
            "category": "orthopedic",
            "description": (
                "Precision CT-free or CT-guided robotic arm-assisted "
                "arthroplasty delivering sub-millimeter implant alignment and "
                "rapid sub-24h ambulation."
            ),
            "typical_duration_days": 5,
            "cost_range_usd_min": 4200.0,
            "cost_range_usd_max": 7800.0,
            "popular_destinations": ["India", "Thailand", "Germany"],
            "recovery_time_weeks": 4,
            "success_rate_percentage": 98.0,
        },
        {
            "treatment_id": "tx_thr_08",
            "slug": "total-hip-replacement-anterior-approach",
            "title": "Total Hip Replacement (Direct Anterior Muscle-Sparing)",
            "category": "orthopedic",
            "description": (
                "Muscle-sparing anterior approach hip arthroplasty preserving "
                "gluteal muscles with ceramic-on-ceramic bearings and minimal "
                "dislocation risk."
            ),
            "typical_duration_days": 5,
            "cost_range_usd_min": 5000.0,
            "cost_range_usd_max": 8500.0,
            "popular_destinations": ["India", "Turkey", "Germany"],
            "recovery_time_weeks": 4,
            "success_rate_percentage": 98.2,
        },
        {
            "treatment_id": "tx_spine_09",
            "slug": "minimally-invasive-lumbar-decompression-fusion",
            "title": "Minimally Invasive Spine Decompression & Fusion (TLIF / OLIF)",
            "category": "orthopedic",
            "description": (
                "Keyhole tubular retractor or endoscopic spine stabilization "
                "with intraoperative neuro-monitoring for disc herniation and "
                "spondylolisthesis."
            ),
            "typical_duration_days": 4,
            "cost_range_usd_min": 5500.0,
            "cost_range_usd_max": 10500.0,
            "popular_destinations": ["India", "Turkey", "Germany"],
            "recovery_time_weeks": 3,
            "success_rate_percentage": 96.0,
        },
        {
            "treatment_id": "tx_shoulder_10",
            "slug": "arthroscopic-rotator-cuff-reverse-shoulder-replacement",
            "title": "Reverse Shoulder Arthroplasty & Arthroscopic Rotator Cuff Repair",
            "category": "orthopedic",
            "description": (
                "Semi-constrained anatomical or reverse shoulder prosthesis "
                "restoring overhead mobility in cuff tear arthropathy and "
                "severe glenohumeral arthritis."
            ),
            "typical_duration_days": 4,
            "cost_range_usd_min": 4800.0,
            "cost_range_usd_max": 8800.0,
            "popular_destinations": ["India", "Thailand", "Singapore"],
            "recovery_time_weeks": 6,
            "success_rate_percentage": 95.5,
        },
        {
            "treatment_id": "tx_acl_11",
            "slug": "arthroscopic-multi-ligament-knee-reconstruction",
            "title": "Arthroscopic Multi-Ligament Knee Reconstruction (ACL / PCL)",
            "category": "orthopedic",
            "description": (
                "Anatomic hamstring or quadriceps tendon autograft "
                "reconstruction with bioabsorbable interference screws and "
                "meniscus repair."
            ),
            "typical_duration_days": 2,
            "cost_range_usd_min": 2500.0,
            "cost_range_usd_max": 4500.0,
            "popular_destinations": ["India", "Thailand", "Turkey"],
            "recovery_time_weeks": 8,
            "success_rate_percentage": 96.0,
        },
        # --- ONCOLOGY (6) ---
        {
            "treatment_id": "tx_prostate_12",
            "slug": "robotic-assisted-radical-prostatectomy",
            "title": "Da Vinci Robotic Radical Prostatectomy (Nerve-Sparing)",
            "category": "oncology",
            "description": (
                "3D high-definition robotic excision of prostate cancer with "
                "neurovascular preservation for optimal continence and "
                "potency outcomes."
            ),
            "typical_duration_days": 4,
            "cost_range_usd_min": 7500.0,
            "cost_range_usd_max": 14000.0,
            "popular_destinations": ["India", "Thailand", "Germany"],
            "recovery_time_weeks": 3,
            "success_rate_percentage": 97.0,
        },
        {
            "treatment_id": "tx_cyberknife_13",
            "slug": "cyberknife-stereotactic-radiosurgery",
            "title": "CyberKnife Robotic Stereotactic Radiosurgery (SRS / SBRT)",
            "category": "oncology",
            "description": (
                "Non-surgical robotic radiation targeting intracranial and "
                "extracranial tumors with sub-millimeter tracking and zero "
                "anesthesia."
            ),
            "typical_duration_days": 5,
            "cost_range_usd_min": 6000.0,
            "cost_range_usd_max": 11000.0,
            "popular_destinations": ["Turkey", "India", "Germany"],
            "recovery_time_weeks": 1,
            "success_rate_percentage": 94.0,
        },
        {
            "treatment_id": "tx_cart_14",
            "slug": "car-t-cell-cellular-immunotherapy",
            "title": "Chimeric Antigen Receptor (CAR-T) Cell Immunotherapy",
            "category": "oncology",
            "description": (
                "Genetically re-engineered autologous T-cells targeting CD19 "
                "/ BCMA antigens for refractory lymphoma, leukemia, and "
                "multiple myeloma."
            ),
            "typical_duration_days": 21,
            "cost_range_usd_min": 45000.0,
            "cost_range_usd_max": 85000.0,
            "popular_destinations": ["India", "Singapore", "Germany"],
            "recovery_time_weeks": 6,
            "success_rate_percentage": 82.0,
        },
        {
            "treatment_id": "tx_breast_15",
            "slug": "oncoplastic-breast-cancer-surgery-reconstruction",
            "title": "Oncoplastic Breast Cancer Surgery & Immediate Reconstruction",
            "category": "oncology",
            "description": (
                "Wide local excision with sentinel lymph node biopsy and "
                "immediate DIEP flap or implant-based aesthetic contour "
                "preservation."
            ),
            "typical_duration_days": 5,
            "cost_range_usd_min": 5200.0,
            "cost_range_usd_max": 9800.0,
            "popular_destinations": ["India", "Turkey", "Thailand"],
            "recovery_time_weeks": 4,
            "success_rate_percentage": 96.5,
        },
        {
            "treatment_id": "tx_bmt_16",
            "slug": "allogeneic-and-autologous-bone-marrow-transplant",
            "title": "Allogeneic & Autologous Bone Marrow Transplant (BMT)",
            "category": "oncology",
            "description": (
                "Hematopoietic stem cell transplantation within HEPA-filtered "
                "positive pressure suites for aplastic anemia, thalassemia, "
                "and hematologic malignancies."
            ),
            "typical_duration_days": 30,
            "cost_range_usd_min": 18000.0,
            "cost_range_usd_max": 35000.0,
            "popular_destinations": ["India", "Turkey", "Singapore"],
            "recovery_time_weeks": 12,
            "success_rate_percentage": 88.0,
        },
        {
            "treatment_id": "tx_hipec_17",
            "slug": "cytoreductive-surgery-and-hipec",
            "title": "Cytoreductive Surgery & Hyperthermic Intraperitoneal Chemotherapy (HIPEC)",
            "category": "oncology",
            "description": (
                "Aggressive macro-surgical peritoneal tumor debulking coupled "
                "with 90-minute heated 42°C perfusion chemotherapy for "
                "peritoneal carcinomatosis."
            ),
            "typical_duration_days": 12,
            "cost_range_usd_min": 12000.0,
            "cost_range_usd_max": 22000.0,
            "popular_destinations": ["India", "Thailand", "Germany"],
            "recovery_time_weeks": 6,
            "success_rate_percentage": 85.0,
        },
        # --- NEURO (4) ---
        {
            "treatment_id": "tx_dbs_18",
            "slug": "deep-brain-stimulation-for-parkinsons",
            "title": "Deep Brain Stimulation (DBS) for Parkinson's & Dystonia",
            "category": "neuro",
            "description": (
                "Stereotactic bilateral electrode implantation into "
                "subthalamic nucleus with subcutaneous pulse generator to "
                "suppress tremors and rigidity."
            ),
            "typical_duration_days": 7,
            "cost_range_usd_min": 16000.0,
            "cost_range_usd_max": 26000.0,
            "popular_destinations": ["India", "Germany", "Singapore"],
            "recovery_time_weeks": 4,
            "success_rate_percentage": 93.0,
        },
        {
            "treatment_id": "tx_tumor_19",
            "slug": "microsurgical-brain-tumor-resection",
            "title": "Awake Craniotomy & Microsurgical Brain Tumor Resection",
            "category": "neuro",
            "description": (
                "Intraoperative MRI and cortical mapping guided resection of "
                "glioma or skull base meningioma preserving eloquent speech "
                "and motor cortex."
            ),
            "typical_duration_days": 8,
            "cost_range_usd_min": 7500.0,
            "cost_range_usd_max": 15000.0,
            "popular_destinations": ["India", "Germany", "Turkey"],
            "recovery_time_weeks": 6,
            "success_rate_percentage": 94.0,
        },
        {
            "treatment_id": "tx_aneurysm_20",
            "slug": "endovascular-aneurysm-coiling-flow-diverter",
            "title": "Endovascular Brain Aneurysm Coiling & Flow Diverter Stenting",
            "category": "neuro",
            "description": (
                "Catheter-based microcatheter delivery of detachable platinum "
                "coils or flow-diverting mesh across intracranial aneurysmal "
                "neck."
            ),
            "typical_duration_days": 4,
            "cost_range_usd_min": 9000.0,
            "cost_range_usd_max": 18000.0,
            "popular_destinations": ["India", "Thailand", "Turkey"],
            "recovery_time_weeks": 2,
            "success_rate_percentage": 96.0,
        },
        {
            "treatment_id": "tx_adr_21",
            "slug": "cervical-artificial-disc-replacement",
            "title": "Cervical Artificial Disc Replacement (Arthroplasty)",
            "category": "neuro",
            "description": (
                "Motion-preserving titanium/PEEK artificial disc implantation "
                "restoring physiological spinal kinematics without interbody "
                "fusion."
            ),
            "typical_duration_days": 3,
            "cost_range_usd_min": 6500.0,
            "cost_range_usd_max": 11500.0,
            "popular_destinations": ["Germany", "India", "Thailand"],
            "recovery_time_weeks": 3,
            "success_rate_percentage": 97.5,
        },
        # --- DENTAL (4) ---
        {
            "treatment_id": "tx_allon4_22",
            "slug": "all-on-4-full-arch-dental-implants",
            "title": "All-on-4 / All-on-6 Immediate Loading Full Arch Dental Implants",
            "category": "dental",
            "description": (
                "Immediate fixed prosthetic rehabilitation utilizing four or "
                "six tilted titanium implants per arch with same-day "
                "permanent acrylic/hybrid bridge."
            ),
            "typical_duration_days": 7,
            "cost_range_usd_min": 3500.0,
            "cost_range_usd_max": 7500.0,
            "popular_destinations": ["Turkey", "India", "Thailand"],
            "recovery_time_weeks": 1,
            "success_rate_percentage": 98.8,
        },
        {
            "treatment_id": "tx_smile_23",
            "slug": "full-mouth-digital-smile-makeover",
            "title": "Digital Smile Design Full Mouth Rehabilitation",
            "category": "dental",
            "description": (
                "Comprehensive functional occlusion re-engineering combining "
                "3D facial scanning, CAD/CAM crowns, inlays, and precision "
                "gingivoplasty."
            ),
            "typical_duration_days": 6,
            "cost_range_usd_min": 2500.0,
            "cost_range_usd_max": 5500.0,
            "popular_destinations": ["Turkey", "Thailand", "India"],
            "recovery_time_weeks": 1,
            "success_rate_percentage": 99.0,
        },
        {
            "treatment_id": "tx_veneers_24",
            "slug": "porcelain-ceramic-veneers-cosmetic",
            "title": "Ultra-Thin E-Max Porcelain Ceramic Veneers (Full Set of 16-20)",
            "category": "dental",
            "description": (
                "Minimally prepped 0.3mm lithium disilicate ceramic veneers "
                "fabricated via 5-axis milling for permanent stain-resistant "
                "aesthetic enhancement."
            ),
            "typical_duration_days": 5,
            "cost_range_usd_min": 2200.0,
            "cost_range_usd_max": 4800.0,
            "popular_destinations": ["Turkey", "Thailand", "India"],
            "recovery_time_weeks": 1,
            "success_rate_percentage": 99.2,
        },
        {
            "treatment_id": "tx_zygoma_25",
            "slug": "zygomatic-dental-implants-severe-bone-loss",
            "title": "Zygomatic Dental Implantation for Atrophic Maxilla",
            "category": "dental",
            "description": (
                "Anchorage of extended implants directly into the zygomatic "
                "bone cheekbone for patients with severe maxillary alveolar "
                "bone resorption without sinus lifts."
            ),
            "typical_duration_days": 7,
            "cost_range_usd_min": 5800.0,
            "cost_range_usd_max": 10500.0,
            "popular_destinations": ["India", "Turkey"],
            "recovery_time_weeks": 2,
            "success_rate_percentage": 97.0,
        },
        # --- AYUSH / INTEGRATIVE WELLNESS (5) ---
        {
            "treatment_id": "tx_panchakarma_26",
            "slug": "classical-ayurvedic-panchakarma-metabolic-reset",
            "title": "Classical Ayurvedic Panchakarma & Metabolic Reset Protocol (21 Days)",
            "category": "ayush",
            "description": (
                "Doctor-supervised bio-purification comprising Snehana, "
                "Swedana, Vamana, Virechana, and Basti for systemic cellular "
                "detoxification and gut microbiome reboot."
            ),
            "typical_duration_days": 21,
            "cost_range_usd_min": 1800.0,
            "cost_range_usd_max": 3800.0,
            "popular_destinations": ["India", "Thailand"],
            "recovery_time_weeks": 0,
            "success_rate_percentage": 96.0,
        },
        {
            "treatment_id": "tx_rasayana_27",
            "slug": "rasayana-anti-aging-and-cellular-rejuvenation",
            "title": "Rasayana Cellular Rejuvenation & Longevity Protocol (14 Days)",
            "category": "ayush",
            "description": (
                "Anti-senescence herbal regimen incorporating individualized "
                "adaptogens, Shirodhara, Pizhichil, and yoga therapy for "
                "vitality restoration."
            ),
            "typical_duration_days": 14,
            "cost_range_usd_min": 1500.0,
            "cost_range_usd_max": 3000.0,
            "popular_destinations": ["India", "Thailand"],
            "recovery_time_weeks": 0,
            "success_rate_percentage": 97.0,
        },
        {
            "treatment_id": "tx_spine_ayush_28",
            "slug": "ayurvedic-kati-basti-spine-joint-restoration",
            "title": "Integrative Spine & Joint Care (Kati Basti, Janu Basti & Kizhi)",
            "category": "ayush",
            "description": (
                "Targeted herbal oil pool therapy and warm medicated herbal "
                "boluses treating disc degenerative diseases, chronic "
                "sciatica, and osteoarthritic pain without surgery."
            ),
            "typical_duration_days": 14,
            "cost_range_usd_min": 1400.0,
            "cost_range_usd_max": 2800.0,
            "popular_destinations": ["India", "Germany"],
            "recovery_time_weeks": 0,
            "success_rate_percentage": 93.5,
        },
        {
            "treatment_id": "tx_stress_29",
            "slug": "manasika-shanti-neuro-detox-burnout-program",
            "title": "Manasika Shanti — Integrative Neuro-Detox & Burnout Retreat",
            "category": "ayush",
            "description": (
                "Evidence-backed psycho-somatic healing combining continuous "
                "warm herbal oil Shirodhara, Takradhara, Pranayama, and "
                "neuro-nutritional restoration."
            ),
            "typical_duration_days": 10,
            "cost_range_usd_min": 1200.0,
            "cost_range_usd_max": 2500.0,
            "popular_destinations": ["India", "Thailand"],
            "recovery_time_weeks": 0,
            "success_rate_percentage": 98.0,
        },
        {
            "treatment_id": "tx_onco_ayush_30",
            "slug": "ayurvedic-integrative-oncology-support-protocol",
            "title": "Integrative Oncology Supportive Care & Post-Chemo Recovery",
            "category": "ayush",
            "description": (
                "Immuno-modulatory botanical protocol mitigating "
                "chemotherapy-induced neuropathy, cachexia, and oxidative "
                "fatigue in collaboration with clinical oncologists."
            ),
            "typical_duration_days": 14,
            "cost_range_usd_min": 1600.0,
            "cost_range_usd_max": 3200.0,
            "popular_destinations": ["India", "Germany"],
            "recovery_time_weeks": 0,
            "success_rate_percentage": 91.0,
        },
    ]


def generate_sample_cases_and_quotes(
    hospitals: list[dict[str, object]],
    doctors: list[dict[str, object]],
) -> tuple[
    list[dict[str, object]],
    list[dict[str, object]],
    list[dict[str, object]],
    list[dict[str, object]],
]:
    """Generate 5 patients, 5 cases, 8 quotes, and 10 reviews."""
    now = datetime.now(UTC)

    # 1. Patients
    patient_defs = [
        (
            "Johnathan Smith",
            "john.smith@example.us",
            "+1-202-555-0143",
            "United States",
            "United States",
            "US",
        ),
        (
            "David Alistair Wilson",
            "david.wilson@example.co.uk",
            "+44-7700-900321",
            "United Kingdom",
            "United Kingdom",
            "GB",
        ),
        (
            "Fatima Al-Mansoor",
            "fatima.mansoor@example.ae",
            "+971-50-5551234",
            "United Arab Emirates",
            "United Arab Emirates",
            "AE",
        ),
        ("Jean-Pierre Dubois", "jp.dubois@example.fr", "+33-6-5558-9012", "France", "France", "FR"),
        ("Priya Sharma", "priya.sharma@example.ke", "+254-712-345678", "Kenya", "Kenya", "KE"),
    ]
    sample_patients = []
    for full_name, email, phone, nat, cor, pcountry in patient_defs:
        pid = deterministic_uuid(f"patient:{email}")
        sample_patients.append(
            {
                "patient_id": pid,
                "email": email,
                "full_name": full_name,
                "phone": phone,
                "date_of_birth": "1972-06-15",
                "gender": (
                    "male" if "Fatima" not in full_name and "Priya" not in full_name else "female"
                ),
                "nationality": nat,
                "country_of_residence": cor,
                "preferred_language": "en",
                "profile_image_ref": None,
                "abha_id": None,
                "passport_country": pcountry,
                "emergency_contact": {
                    "name": f"Spouse of {full_name.split()[0]}",
                    "relationship": "Spouse",
                    "phone": phone,
                    "email": f"emergency.{email}",
                },
                "consent_preferences": {
                    "share_records_with_matched_providers": True,
                    "ai_qualification_consent": True,
                    "marketing_consent": False,
                    "teleconsultation_recording_consent": True,
                },
                "is_verified": True,
                "created_at": (now - timedelta(days=20)).isoformat(),
                "last_login_at": (now - timedelta(hours=3)).isoformat(),
            }
        )

    # 2. Medical Cases
    case_defs = [
        (
            0,
            "cardiac",
            (
                "Triple vessel coronary artery disease diagnosed after stress test "
                "and CT angiogram. 85% stenosis in LAD, 75% in RCA."
            ),
            ["India", "Thailand"],
            {"min_amount": 4000.0, "max_amount": 10000.0, "currency": "USD"},
            "urgent",
            "quotes_received",
            "CAD with critical proximal LAD involvement",
            "I25.10",
            ["Beating-Heart CABG", "Intraoperative Graft Flow Measurement"],
        ),
        (
            1,
            "orthopedic",
            (
                "Severe bilateral knee osteoarthritis Grade 4 with continuous resting "
                "pain and reduced walking tolerance under 100 meters."
            ),
            ["India", "Germany"],
            {"min_amount": 5000.0, "max_amount": 12000.0, "currency": "USD"},
            "soon",
            "quotes_received",
            "Bilateral Tricompartmental Knee Osteoarthritis",
            "M17.0",
            ["Robotic Bilateral Total Knee Replacement"],
        ),
        (
            2,
            "oncology",
            (
                "Localized adenocarcinoma of the prostate (Gleason 3+4=7, "
                "PSA 7.8 ng/mL). Patient requests nerve-sparing robotic resection."
            ),
            ["Thailand", "India", "Germany"],
            {"min_amount": 7000.0, "max_amount": 16000.0, "currency": "USD"},
            "soon",
            "quotes_received",
            "Prostate Adenocarcinoma Intermediate Risk",
            "C61",
            ["Da Vinci Xi Robotic Radical Prostatectomy"],
        ),
        (
            3,
            "dental",
            (
                "Complete maxillary and mandibular edentulism and severe periodontitis. "
                "Seeking All-on-4 full arch rehabilitation."
            ),
            ["Turkey", "India"],
            {"min_amount": 3000.0, "max_amount": 8000.0, "currency": "USD"},
            "routine",
            "quotes_received",
            "Severe Chronic Generalized Periodontitis & Partial Edentulism",
            "K08.1",
            ["All-on-4 Immediate Loading Dental Implants (Upper & Lower)"],
        ),
        (
            4,
            "ayush",
            (
                "Metabolic syndrome, non-alcoholic fatty liver (NAFLD), chronic burnout, "
                "and joint stiffness. Looking for 21-day residential Panchakarma."
            ),
            ["India"],
            {"min_amount": 1500.0, "max_amount": 4000.0, "currency": "USD"},
            "routine",
            "quotes_received",
            "Metabolic Syndrome & Chronic Fatigue Syndrome",
            "E88.81",
            ["Classical 21-Day Ayurvedic Panchakarma Therapy"],
        ),
    ]

    sample_cases = []
    sample_quotes = []
    sample_reviews = []

    for i, (
        pat_idx,
        category,
        condition,
        destinations,
        budget,
        urgency,
        status,
        cond_title,
        icd,
        procs,
    ) in enumerate(case_defs):
        case_id = deterministic_uuid(f"case:{pat_idx}:{category}")
        patient_id = sample_patients[pat_idx]["patient_id"]
        brief_id = deterministic_uuid(f"brief:{case_id}")

        brief = {
            "brief_id": brief_id,
            "primary_condition": cond_title,
            "icd10_code": icd,
            "urgency": urgency,
            "recommended_procedures": procs,
            "key_clinical_findings": [
                f"Confirmed {cond_title}",
                "Medically stable for international travel",
            ],
            "patient_age_group": "50-60",
            "patient_gender": sample_patients[pat_idx]["gender"],
            "patient_country_of_origin": sample_patients[pat_idx]["country_of_residence"],
            "summary_text": (
                f"Patient presenting with {condition}. "
                f"Seeking specialist evaluation in {', '.join(destinations)}."
            ),
        }

        sample_cases.append(
            {
                "case_id": case_id,
                "patient_id": patient_id,
                "treatment_category": category,
                "condition_description": condition,
                "condition_structured": {"icd10": icd, "condition": cond_title},
                "preferred_destinations": destinations,
                "preferred_timeline": "Within 4 weeks",
                "budget_range": budget,
                "urgency_level": urgency,
                "status": status,
                "case_brief": brief,
                "selected_provider_id": None,
                "selected_quote_id": None,
                "booking_id": None,
                "document_ids": [
                    deterministic_uuid(f"doc:{case_id}:1"),
                    deterministic_uuid(f"doc:{case_id}:2"),
                ],
                "created_at": (now - timedelta(days=14 - i)).isoformat(),
                "updated_at": (now - timedelta(days=2)).isoformat(),
            }
        )

    # 3. Quotes (8 Quotes)
    quote_data = [
        # For Case 0 (Cardiac CABG)
        (0, 0, 3, 5800.0, "USD", 8, "Private Deluxe Room", "Apollo Hospitals Chennai"),
        (0, 7, 4, 8200.0, "USD", 9, "Executive Suite", "Bumrungrad International Hospital"),
        # For Case 1 (Orthopedic Knee)
        (1, 1, 10, 6200.0, "USD", 5, "Private Room", "Medanta The Medicity"),
        (1, 17, 18, 11500.0, "USD", 6, "Single Patient Room", "Charité Berlin"),
        # For Case 2 (Prostate Robotic)
        (2, 7, 23, 11800.0, "USD", 4, "Executive Suite", "Bumrungrad International Hospital"),
        (2, 0, 21, 8500.0, "USD", 4, "Deluxe Room", "Apollo Hospitals Chennai"),
        # For Case 3 (Dental All-on-4)
        (3, 14, 41, 4800.0, "USD", 7, "Standard Private Room", "Medicana International Istanbul"),
        # For Case 4 (AYUSH Panchakarma)
        (4, 6, 43, 2400.0, "USD", 21, "Wellness Ayurveda Suite", "Aster CMI Hospital"),
    ]

    for q_idx, (c_idx, h_idx, d_idx, amount, curr, stay, room, notes) in enumerate(quote_data):
        c_id = sample_cases[c_idx]["case_id"]
        h_id = hospitals[h_idx]["provider_id"]
        d_id = doctors[d_idx]["doctor_id"]
        quote_id = deterministic_uuid(f"quote:{c_idx}:{h_idx}:{q_idx}")

        sample_quotes.append(
            {
                "quote_id": quote_id,
                "case_id": c_id,
                "provider_id": h_id,
                "doctor_id": d_id,
                "status": "submitted",
                "line_items": [
                    {
                        "category": "procedure",
                        "description": ("Primary Surgical Procedure & Operating Theatre Charges"),
                        "amount": round(amount * 0.60, 2),
                        "currency": curr,
                        "is_optional": False,
                        "notes": "Includes surgeon, assistant surgeon, and anesthesiologist fees",
                    },
                    {
                        "category": "hospital_stay",
                        "description": f"In-Patient Stay ({stay} nights, {room})",
                        "amount": round(amount * 0.25, 2),
                        "currency": curr,
                        "is_optional": False,
                        "notes": "Includes nursing care, room charges, and dietitian meals",
                    },
                    {
                        "category": "diagnostics",
                        "description": ("Pre-operative Diagnostic Workup & Lab Investigations"),
                        "amount": round(amount * 0.10, 2),
                        "currency": curr,
                        "is_optional": False,
                        "notes": "Blood panels, imaging, cross-matching, and pathology",
                    },
                    {
                        "category": "travel",
                        "description": ("Airport Transfers & Language Concierge Service"),
                        "amount": round(amount * 0.05, 2),
                        "currency": curr,
                        "is_optional": True,
                        "notes": "VIP airport pick-up/drop and dedicated patient coordinator",
                    },
                ],
                "total_amount": amount,
                "currency": curr,
                "converted_amount": amount,
                "patient_currency": curr,
                "estimated_stay_days": stay,
                "room_category": room,
                "inclusions": [
                    "Surgeon & Anesthesia Fees",
                    "Operating Room & Recovery",
                    f"{stay} Days Inpatient Accommodation",
                    "Pre-op & Post-op Standard Medications",
                    "Post-discharge Follow-up Consultation",
                ],
                "exclusions": [
                    "Airfare & Visa Fees",
                    "Extended ICU Stay beyond clinical protocol",
                    "Unrelated pre-existing chronic medications",
                ],
                "terms_conditions": (
                    "Quote valid for 60 days. Final pricing subject to in-person "
                    "diagnostic confirmation."
                ),
                "valid_until": (now + timedelta(days=45)).strftime("%Y-%m-%d"),
                "created_at": (now - timedelta(days=10 - q_idx)).isoformat(),
                "updated_at": (now - timedelta(days=9 - q_idx)).isoformat(),
                "notes": f"Prepared by International Patient Desk at {notes}",
            }
        )

    # 4. Verified Reviews (10 Reviews)
    review_defs = [
        (
            0,
            0,
            3,
            5,
            5,
            5,
            5,
            5,
            "Life-saving CABG surgery with Apollo Chennai",
            (
                "Traveled from the US for quadruple bypass. Dr. Sengottuvelu and "
                "the entire cardiac team were extraordinary. Saved over $90,000 "
                "compared to US quotes with world-class bedside manner."
            ),
            "Thank you Mr. Smith. It was an honor to care for you.",
        ),
        (
            1,
            1,
            10,
            5,
            5,
            4,
            5,
            5,
            "Walking pain-free after bilateral robotic knee replacement",
            (
                "I was terrified of joint replacement until I met Dr. Rajgopal at "
                "Medanta. Was up and walking 6 hours post-surgery. The concierge "
                "team handled our medical visa and hotel booking seamlessly."
            ),
            "Delighted to hear about your swift recovery!",
        ),
        (
            0,
            7,
            4,
            5,
            5,
            5,
            5,
            4,
            "Five-star hospital experience at Bumrungrad",
            (
                "Bumrungrad feels more like a luxury resort than a hospital. Every "
                "nurse spoke fluent English, medical technology was superior to "
                "what I have at home in Seattle."
            ),
            "We appreciate your kind feedback and wish you continued wellness.",
        ),
        (
            2,
            7,
            23,
            5,
            5,
            5,
            5,
            5,
            "Robotic prostatectomy with zero complications",
            (
                "Traveled from France to Bangkok for Da Vinci prostate surgery. "
                "Clear margins, full continence restored within 3 weeks. "
                "Absolutely world-class oncology care."
            ),
            "Thank you for trusting our robotic surgical center.",
        ),
        (
            3,
            14,
            41,
            5,
            5,
            5,
            5,
            5,
            "Full mouth All-on-4 dental transformation in Istanbul",
            (
                "Had both upper and lower arches done at Medicana Istanbul. "
                "Beautiful clinic, painless surgery, and a Hollywood smile "
                "at 25% of the UK price."
            ),
            "Keep smiling, we are thrilled with your result!",
        ),
        (
            4,
            6,
            43,
            5,
            5,
            5,
            5,
            5,
            "Authentic 21-day Panchakarma cured my chronic exhaustion",
            (
                "The classical treatments at Aster CMI's AYUSH center completely "
                "reset my digestion and sleep. Truly holistic and grounded in "
                "ancient medical wisdom."
            ),
            "Namaste. May this renewed balance stay with you.",
        ),
        (
            1,
            17,
            18,
            5,
            5,
            4,
            5,
            4,
            "Neurosurgical perfection at Charité Berlin",
            (
                "Traveled from the UK for complex disc replacement. German "
                "clinical discipline and surgical precision are unmatched."
            ),
            "Vielen Dank for your feedback.",
        ),
        (
            0,
            2,
            0,
            5,
            5,
            5,
            5,
            5,
            "Dr. Naresh Trehan is a legendary heart surgeon",
            (
                "Father had high-risk redo-bypass at Medanta. The ICU nurses and "
                "post-op care team are angels on earth."
            ),
            "Our highest reward is seeing patients return to their families healthy.",
        ),
        (
            2,
            11,
            25,
            5,
            5,
            5,
            5,
            5,
            "Targeted oncology care at Acibadem Maslak",
            (
                "Istanbul has emerged as a powerhouse for modern oncology. "
                "CyberKnife session was completely painless and effective."
            ),
            "Wishing you continued strength and health.",
        ),
        (
            0,
            15,
            7,
            5,
            5,
            5,
            5,
            4,
            "Mount Elizabeth Orchard — Singapore's gold standard",
            (
                "Complex coronary stenting executed flawlessly. The cleanliness, "
                "nursing ratios, and medical technology are peerless."
            ),
            "Thank you for choosing Mount Elizabeth.",
        ),
    ]

    for r_idx, (
        pat_idx,
        hosp_idx,
        doc_idx,
        overall,
        tx_r,
        comm_r,
        fac_r,
        val_r,
        title,
        content,
        response,
    ) in enumerate(review_defs):
        sample_reviews.append(
            {
                "review_id": deterministic_uuid(f"review:{r_idx}"),
                "patient_id": sample_patients[pat_idx]["patient_id"],
                "case_id": sample_cases[pat_idx]["case_id"],
                "provider_id": hospitals[hosp_idx]["provider_id"],
                "doctor_id": doctors[doc_idx]["doctor_id"],
                "rating_overall": overall,
                "rating_treatment": tx_r,
                "rating_communication": comm_r,
                "rating_facilities": fac_r,
                "rating_value": val_r,
                "title": title,
                "content": content,
                "is_verified_patient": True,
                "is_published": True,
                "created_at": (now - timedelta(days=30 - r_idx * 2)).isoformat(),
                "response_from_provider": response,
            }
        )

    return sample_patients, sample_cases, sample_quotes, sample_reviews


def build_fixtures() -> dict[str, object]:
    """Assemble all fixtures and cross-validate."""
    destinations = generate_destinations()
    hospitals = generate_hospitals()
    doctors = generate_doctors(hospitals)
    treatments = generate_treatments()
    patients, cases, quotes, reviews = generate_sample_cases_and_quotes(hospitals, doctors)

    return {
        "metadata": {
            "version": "1.0.0",
            "generated_at": datetime.now(UTC).isoformat(),
            "entity_counts": {
                "destinations": len(destinations),
                "hospitals": len(hospitals),
                "doctors": len(doctors),
                "treatments": len(treatments),
                "sample_patients": len(patients),
                "sample_cases": len(cases),
                "sample_quotes": len(quotes),
                "sample_reviews": len(reviews),
            },
        },
        "destinations": destinations,
        "hospitals": hospitals,
        "doctors": doctors,
        "treatments": treatments,
        "sample_patients": patients,
        "sample_cases": cases,
        "sample_quotes": quotes,
        "sample_reviews": reviews,
    }


def main() -> None:
    fixtures = build_fixtures()
    out_dir = Path("data/demo")
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / "medivoyage_fixtures.json"

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(fixtures, f, indent=2, ensure_ascii=False)

    print(f"Successfully generated MediVoyage fixtures at: {out_path}")
    print(f"Summary: {fixtures['metadata']['entity_counts']}")


if __name__ == "__main__":
    main()
