/** Filled in at build time from package.json, the CI run number and the git commit. */
export const APP_VERSION: string = __APP_VERSION__;
export const BUILD_NUMBER: string = __BUILD_NUMBER__;
export const GIT_SHA: string = __GIT_SHA__;
export const BUILD_DATE: string = __BUILD_DATE__;
export const VERSION_LABEL = `v${APP_VERSION}+${BUILD_NUMBER}.${GIT_SHA}`;
