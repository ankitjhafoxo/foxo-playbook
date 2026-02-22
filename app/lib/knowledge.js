/**
 * FOXO Knowledge Store
 * Static reference data: MODE engine rules, anti-hallucination framework, cluster-to-system mapping
 */

export const MODE_ENGINE = {
    bands: ['LOW', 'LOW-NORMAL', 'OPTIMAL', 'HIGH-NORMAL', 'HIGH'],

    categories: {
        'CONSTRAINT': 'Where is pressure building? (Iron, TSAT, insulin, TSH, vitamins, amino acids, lactate)',
        'INTEGRATIVE': 'How long? (Ferritin, HbA1c, RDW, ApoB, homocysteine, ESR, heavy metals)',
        'EXPRESSION': 'Body still delivering? (Hb, FT3, ALT, eGFR, MCH, albumin, Hct)',
        'SAFETY': 'Safe to optimise? Hard veto. (Severe anemia, critical electrolytes, lead >150)',
        'CONTEXT': 'Adjusts confidence of other markers, never changes reality. (hs-CRP, TG/HDL, omega ratios)',
    },

    clusters: {
        'C1': { name: 'Iron & Oxygen Delivery', short: 'Iron/O2' },
        'C2': { name: 'Inflammation / Immune Load', short: 'Inflammation' },
        'C3': { name: 'Fuel Partitioning (Glucose-Insulin)', short: 'Fuel' },
        'C4': { name: 'Lipid Transport', short: 'Lipid' },
        'C5': { name: 'Thyroid Signaling', short: 'Thyroid' },
        'C6': { name: 'Mitochondrial Throughput', short: 'Mito' },
        'C7': { name: 'Detox / Toxic Load', short: 'Detox' },
        'C8': { name: 'Electrolyte & Acid-Base', short: 'Electrolyte' },
    },

    states: ['STABLE', 'COMPENSATING', 'STRAINED', 'FAILED'],

    protocols: {
        'STABLE': 'MAINTAIN',
        'COMPENSATING': 'SUPPORT',
        'STRAINED': 'CORRECT',
        'FAILED': 'PROTECT/ESCALATE',
    },

    stateLogic: {
        FAILED: 'IF Safety marker triggered -> FAILED',
        STRAINED: 'ELSE IF Expression markers slipping + Integrative confirms chronicity -> STRAINED',
        COMPENSATING: 'ELSE IF Constraint markers abnormal BUT Expression markers hold -> COMPENSATING',
        STABLE: 'ELSE IF all near-optimal -> STABLE',
    },
};

export const FOXO_SYSTEMS = [
    {
        id: 1,
        name: 'Metabolic Health',
        emoji: '🧬',
        subSystem: 'Metabolism + Mito',
        clusters: ['C3', 'C6', 'C4', 'C5'],
    },
    {
        id: 2,
        name: 'Immunity',
        emoji: '🔥',
        subSystem: 'Inflammation',
        clusters: ['C2', 'C7', 'C1'],
    },
    {
        id: 3,
        name: 'Musculoskeletal',
        emoji: '💪',
        subSystem: 'Muscle',
        clusters: ['C1', 'C8', 'C2', 'C3', 'C6'],
    },
    {
        id: 4,
        name: 'Hormonal',
        emoji: '❤️',
        subSystem: 'Sex Hormones',
        clusters: ['C5', 'C3', 'C2'],
    },
    {
        id: 5,
        name: 'Cognition',
        emoji: '🧠',
        subSystem: 'Brain',
        clusters: ['C2', 'C6', 'C3', 'C7', 'C4'],
    },
    {
        id: 6,
        name: 'Gut',
        emoji: '🌿',
        subSystem: 'Gut',
        clusters: ['C2', 'C7', 'C8'],
    },
    {
        id: 7,
        name: 'Cardiovascular',
        emoji: '🧪',
        subSystem: 'Lipid',
        clusters: ['C4', 'C2', 'C1', 'C3'],
    },
    {
        id: 8,
        name: 'Endurance',
        emoji: '🔋',
        subSystem: 'Mito efficiency',
        clusters: ['C6', 'C1', 'C3'],
    },
    {
        id: 9,
        name: 'Detoxification',
        emoji: '🛡️',
        subSystem: 'Detox',
        clusters: ['C7', 'C2', 'C6', 'C8'],
    },
];

export const ANTI_HALLUCINATION_RULES = [
    'CITE OR DON\'T CLAIM: Every clinical statement must cite marker name + exact value + exact FOXO status.',
    'NO INVENTED MARKERS: Only reference biomarkers present in the input.',
    'VALUE FIDELITY: Use EXACT values and units. No rounding.',
    'STATUS FIDELITY: Use the EXACT FOXO status assigned. Do not reclassify.',
    'SYMPTOM ANCHORING: Only reference symptoms from the member\'s clinical history.',
    'NO DIAGNOSIS: Use "patterns consistent with", "suggestive of". Never "the member has [disease]."',
    'MEDICATION FIDELITY: Reference only medications listed.',
    'TRACEABILITY: Every recommendation must trace to a specific finding.',
    'UNTESTED MARKERS: If analysis requires a marker not in the data, state "not tested."',
];

export const SHEET3_SECTIONS = [
    'Heavy Metal Testing',
    'Complete Blood Count',
    'Fat-Soluble Vitamins',
    'Vitamin B Complex',
    'Hormones & Associated Proteins',
    'Inflammatory Markers',
    'Thyroid Function Tests',
    'Blood Glucose Markers',
    'Iron Status',
    'Lipid Profile',
    'Others',
    'Kidney & Renal Functioning',
    'Liver Function Tests',
    'Omega Acid Profile',
    'Vitamin B12 & Folate Metabolism',
    'Vitamin Metabolism',
    'Fatty Acid Metabolism',
    'Carbohydrate Metabolism',
    'Gut Dysbiosis',
    'Detoxification Health',
    'Energy Production Metabolism',
    'Protein Intake, Muscle Catabolism & Oxalate Metabolism',
    'Mineral Sufficiency',
    'Amino Acid Sufficiency',
];

export const METABOLOMICS_SECTIONS = SHEET3_SECTIONS.slice(14); // Sections 15-24
export const BLOOD_SECTIONS = SHEET3_SECTIONS.slice(0, 14); // Sections 1-14
