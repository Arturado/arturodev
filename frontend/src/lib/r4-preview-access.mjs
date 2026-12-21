export function r4PreviewAllowed(env) {
  return env.NODE_ENV === 'development' || (
    env.VERCEL_ENV === 'preview' &&
    env.VERCEL_GIT_COMMIT_REF === 'feat/r4-conversational-contact'
  );
}

export function r4RequestAllowed(env) {
  return env.VERCEL_ENV === 'production' || r4PreviewAllowed(env);
}
