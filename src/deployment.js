// Node tests, the WeChat bundle and offline HTML have no Pages build flag.
export const isPages = typeof __FEIYI_PAGES__ !== 'undefined' && __FEIYI_PAGES__
export const repository = 'https://github.com/shangjing123/feiyi-studio'
export const siteURL =
  typeof location !== 'undefined' && (isPages || location.protocol === 'https:')
    ? new URL('./', location.href).href
    : 'https://shangjing123.github.io/feiyi-studio/'
