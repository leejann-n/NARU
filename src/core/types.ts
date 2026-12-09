import type { ACCOUNT_STATUSES, COHORTS, COUNTRIES, LANGUAGES } from './constants';

export type Country = (typeof COUNTRIES)[number];
export type Language = (typeof LANGUAGES)[number];
export type Cohort = (typeof COHORTS)[number];
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];
/** 'YYYY-MM-DD' (KST) */
export type DateString = string;
