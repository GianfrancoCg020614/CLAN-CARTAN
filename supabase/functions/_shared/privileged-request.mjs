// Use the caller's already authenticated token, including its Auth session ID.
// Business permissions still apply in the caller after the session check.
export async function hasRequiredPrivilegedVerification(root, key, bearer, fetcher = fetch) {
  try {
    const response = await fetcher(root + '/rest/v1/rpc/cc_privileged_request_allowed', {
      method: 'POST',
      headers: { apikey: key, Authorization: bearer, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(6000),
      redirect: 'error',
    });
    return response.ok && await response.json() === true;
  } catch {
    return false;
  }
}
