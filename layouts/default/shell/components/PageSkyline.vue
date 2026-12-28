<template>
  <svg class="skyline" viewBox="0 0 306 56" aria-hidden="true" fill="none">
    <defs>
      <pattern
        id="owl-window"
        width="6"
        height="9"
        patternUnits="userSpaceOnUse"
      >
        <rect width="4" height="6.5" y="1" fill="currentColor" opacity=".68" />
      </pattern>
      <g id="owl-tower">
        <path d="M0 0 20 -5 56 -1 56 36H0Z" fill="var(--owl-surface)" />
        <path d="M0 0 20 -5V36H0Z" fill="currentColor" opacity=".43" />
        <path d="M3 3 16 0V36H3Z" fill="currentColor" opacity=".35" />
        <path d="M23 0 53 3V36H23Z" fill="url(#owl-window)" />
        <path d="M0 0 20 -5 56 -1" stroke="currentColor" />
      </g>
      <g id="owl-tree">
        <ellipse
          cy="-10"
          rx="5.4"
          ry="7.8"
          fill="var(--owl-detail-ink)"
          opacity=".77"
        />
        <path d="M0 0V-12m0 6-3-4m3 2 3-4" stroke="currentColor" />
      </g>
    </defs>
    <circle cx="56" cy="26" r="15" fill="#ffc56c" opacity=".92" />
    <path
      d="M6 26c5-5 12-6 18-5 5-9 16-9 21 0 7 0 11 2 14 5M261 22c4-6 8-6 13-6 5-6 13-6 17 1 4-1 8 2 11 5"
      fill="var(--owl-surface)"
    />
    <path
      d="M91 14q4-2 8 2 3-5 8-4m-31 8q3-2 6 1 2-3 5-3"
      stroke="currentColor"
      stroke-linecap="round"
    />
    <path
      d="M2 48 50 37 110 42 167 25 204 27 253 16 305 42V50H2Z"
      fill="currentColor"
      opacity=".09"
    />
    <ellipse
      cx="158"
      cy="49"
      rx="146"
      ry="4"
      fill="currentColor"
      opacity=".13"
    />
    <use href="#owl-tower" transform="translate(70 27) scale(.9 .55)" />
    <use href="#owl-tower" transform="translate(174 20) scale(.8 .76)" />
    <use href="#owl-tower" transform="translate(218 8) scale(.85 1.1)" />
    <use href="#owl-tower" transform="translate(132 13) scale(.96 1)" />
    <use href="#owl-tower" transform="translate(92 33) scale(1 .45)" />
    <use href="#owl-tower" transform="translate(195 29) scale(.92 .55)" />
    <path
      d="M109 29h34m27-4h27m12 3h37"
      stroke="var(--owl-detail-ink)"
      stroke-width="2"
    />
    <g opacity=".85">
      <use
        v-for="x in [35, 46, 63, 81, 157, 168, 193, 248, 262, 275, 284]"
        :key="x"
        href="#owl-tree"
        :transform="
          'translate(' + x + ' 50) scale(' + (0.65 + (x % 5) / 8) + ')'
        "
      />
    </g>
    <path d="M24 50H292" stroke="currentColor" stroke-opacity=".4" />
  </svg>
</template>

<style scoped>
.skyline {
  margin-left: auto;
  width: min(25%, 288px);
  height: 49px;
  color: var(--owl-link);
  opacity: 0.64;
  pointer-events: none;
}
html.dark .skyline {
  color: var(--owl-night);
  opacity: 0.42;
}
@media (max-width: 760px) {
  .skyline {
    width: 128px;
  }
}
</style>
