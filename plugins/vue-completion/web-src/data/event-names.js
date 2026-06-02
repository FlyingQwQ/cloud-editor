var EVENT_NAMES = [
  // Mouse events
  { label: 'click', detail: 'Mouse click' },
  { label: 'dblclick', detail: 'Double-click' },
  { label: 'mousedown', detail: 'Mouse button pressed' },
  { label: 'mouseup', detail: 'Mouse button released' },
  { label: 'mouseenter', detail: 'Mouse enters element' },
  { label: 'mouseleave', detail: 'Mouse leaves element' },
  { label: 'mousemove', detail: 'Mouse moves over element' },
  { label: 'mouseover', detail: 'Mouse over element (bubbles)' },
  { label: 'mouseout', detail: 'Mouse out of element (bubbles)' },
  { label: 'contextmenu', detail: 'Right-click context menu' },
  { label: 'auxclick', detail: 'Non-primary button click' },

  // Keyboard events
  { label: 'keydown', detail: 'Key pressed down' },
  { label: 'keyup', detail: 'Key released' },
  { label: 'keypress', detail: 'Key pressed (deprecated)' },

  // Form events
  { label: 'submit', detail: 'Form submitted' },
  { label: 'reset', detail: 'Form reset' },
  { label: 'change', detail: 'Value changed' },
  { label: 'input', detail: 'Input value changed' },
  { label: 'focus', detail: 'Element focused' },
  { label: 'blur', detail: 'Element lost focus' },
  { label: 'focusin', detail: 'Focus in (bubbles)' },
  { label: 'focusout', detail: 'Focus out (bubbles)' },
  { label: 'select', detail: 'Text selected' },
  { label: 'invalid', detail: 'Form validation failed' },

  // Clipboard events
  { label: 'copy', detail: 'Content copied' },
  { label: 'cut', detail: 'Content cut' },
  { label: 'paste', detail: 'Content pasted' },

  // Drag & drop events
  { label: 'drag', detail: 'Element being dragged' },
  { label: 'dragstart', detail: 'Drag started' },
  { label: 'dragend', detail: 'Drag ended' },
  { label: 'dragover', detail: 'Dragged over valid drop target' },
  { label: 'dragenter', detail: 'Dragged element enters target' },
  { label: 'dragleave', detail: 'Dragged element leaves target' },
  { label: 'drop', detail: 'Element dropped' },

  // Touch events
  { label: 'touchstart', detail: 'Touch started' },
  { label: 'touchmove', detail: 'Touch moved' },
  { label: 'touchend', detail: 'Touch ended' },
  { label: 'touchcancel', detail: 'Touch cancelled' },

  // Pointer events
  { label: 'pointerdown', detail: 'Pointer down' },
  { label: 'pointermove', detail: 'Pointer moved' },
  { label: 'pointerup', detail: 'Pointer up' },
  { label: 'pointercancel', detail: 'Pointer cancelled' },
  { label: 'pointerenter', detail: 'Pointer enters' },
  { label: 'pointerleave', detail: 'Pointer leaves' },

  // Scroll / resize / wheel
  { label: 'scroll', detail: 'Element scrolled' },
  { label: 'resize', detail: 'Element resized' },
  { label: 'wheel', detail: 'Mouse wheel' },

  // Media events
  { label: 'play', detail: 'Media started playing' },
  { label: 'pause', detail: 'Media paused' },
  { label: 'ended', detail: 'Media ended' },
  { label: 'loadeddata', detail: 'Media data loaded' },
  { label: 'loadedmetadata', detail: 'Media metadata loaded' },
  { label: 'loadstart', detail: 'Media loading started' },
  { label: 'canplay', detail: 'Media can start playing' },
  { label: 'canplaythrough', detail: 'Media can play through' },
  { label: 'durationchange', detail: 'Media duration changed' },
  { label: 'timeupdate', detail: 'Media time updated' },
  { label: 'volumechange', detail: 'Volume changed' },
  { label: 'ratechange', detail: 'Playback rate changed' },
  { label: 'seeking', detail: 'Seek started' },
  { label: 'seeked', detail: 'Seek ended' },
  { label: 'error', detail: 'Error occurred' },
  { label: 'abort', detail: 'Loading aborted' },

  // Animation / transition events
  { label: 'animationstart', detail: 'CSS animation started' },
  { label: 'animationend', detail: 'CSS animation ended' },
  { label: 'animationiteration', detail: 'CSS animation iteration' },
  { label: 'transitionstart', detail: 'CSS transition started' },
  { label: 'transitionend', detail: 'CSS transition ended' },

  // Vue-specific (component emits)
  { label: 'update:modelValue', detail: 'v-model emit (Vue 3)', documentation: 'Emitted by v-model to update parent state. Use with defineEmits.' }
];

function getEventNameCompletions(prefix) {
  return EVENT_NAMES.filter(function(e) {
    return !prefix || e.label.indexOf(prefix) === 0;
  }).map(function(e) {
    return {
      label: e.label,
      kind: 22, // Event
      detail: e.detail,
      documentation: e.documentation || ('DOM event: ' + e.detail),
      sortText: '1_' + e.label
    };
  });
}

export { EVENT_NAMES, getEventNameCompletions };
