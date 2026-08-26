/**
 * dsh-mic-dictation, host half.
 *
 * The empty apply exists so this package is a real Loader entry on the host
 * and the client half is discovered through the package.json "dsh.client"
 * declaration. All behavior lives in the browser half (./client).
 */
export function apply() {}
