export function lazyCallable (callback, { once = false, rootMargin = '0px', threshold = 0.2 } = {}) {
  return node => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (once) observer.disconnect()
        callback()
      }
    }, { rootMargin, threshold })

    observer.observe(node)
    return () => observer.disconnect()
  }
}

export function trackWidth (node, onWidthChange) {
  const ro = new ResizeObserver(entries => {
    const exactWidth = entries[0].borderBoxSize[0].inlineSize
    onWidthChange(exactWidth)
    
    // crazy that boundingClientRect flickers between integers and decimals
  })
  
  ro.observe(node)
  
  return {
    destroy() {
      ro.disconnect()
    },
    
    // Allow updating the callback
    update(newCallback) {
      onWidthChange = newCallback
    }
  }
}

// crazy that boundingClientRect flickers between integers and decimals
export function trackHeight (node, onHeightChange) {
  const ro = new ResizeObserver(entries => {
    const exactHeight = entries[0].contentRect.height
    onHeightChange(exactHeight)
  })
  
  ro.observe(node)
  
  return {
    destroy() {
      ro.disconnect()
    },
    
    // Allow updating the callback
    update(newCallback) {
      onHeightChange = newCallback
    }
  }
}