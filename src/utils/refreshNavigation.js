// State detail and festival calendar URLs are shareable and must survive refresh, including encoded
// names such as /state/Uttar%20Pradesh. Keep the existing home-on-refresh
// behavior for the other explorer screens.
export function shouldRedirectHomeOnReload(navigationType, pathname) {
  return navigationType === 'reload' && pathname !== '/' && !/^\/state\/[^/]+\/?$/i.test(pathname) && !/^\/festivals\/?$/i.test(pathname);
}
