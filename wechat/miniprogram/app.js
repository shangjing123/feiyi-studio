App({
  onHide() {
    const pages = getCurrentPages()
    const page = pages[pages.length - 1]
    if (page && page.background) page.background()
  },
})
