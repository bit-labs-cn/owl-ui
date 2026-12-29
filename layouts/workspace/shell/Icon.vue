<script setup lang="ts">
import { Icon } from "@iconify/vue/dist/offline";
import igrid from "@iconify-icons/ri/layout-grid-fill";
import ihome from "@iconify-icons/ri/home-4-line";
import iwork from "@iconify-icons/ri/briefcase-4-line";
import istar from "@iconify-icons/ri/star-line";
import ipinned from "@iconify-icons/ri/star-fill";
import ihistory from "@iconify-icons/ri/history-line";
import ifolder from "@iconify-icons/ri/folder-open-line";
import isearch from "@iconify-icons/ri/search-line";
import ileft from "@iconify-icons/ri/layout-left-line";
import iright from "@iconify-icons/ri/layout-right-line";
import inext from "@iconify-icons/ri/arrow-right-s-line";
import iarrow from "@iconify-icons/ri/arrow-right-line";
import idown from "@iconify-icons/ri/arrow-down-s-line";
import iup from "@iconify-icons/ri/arrow-right-up-line";
import ilink from "@iconify-icons/ri/link";
import iclose from "@iconify-icons/ri/close-line";
import imenu from "@iconify-icons/ri/menu-line";
import iprofile from "@iconify-icons/ri/user-3-line";
import iusers from "@iconify-icons/ri/group-line";
import isetting from "@iconify-icons/ri/settings-3-line";
import iclock from "@iconify-icons/ri/time-line";
import imoon from "@iconify-icons/ri/moon-line";
import isun from "@iconify-icons/ri/sun-line";
import iedit from "@iconify-icons/ri/edit-line";
import ispark from "@iconify-icons/ri/sparkling-fill";
import ifilter from "@iconify-icons/ri/filter-3-line";
import ibook from "@iconify-icons/ri/book-open-line";
import iview from "@iconify-icons/ri/pages-line";
import ifile from "@iconify-icons/ri/file-text-fill";
import istack from "@iconify-icons/ri/stack-line";
import icalendar from "@iconify-icons/ri/calendar-line";
import icheck from "@iconify-icons/ri/checkbox-circle-fill";
import iadd from "@iconify-icons/ri/add-line";
import ieye from "@iconify-icons/ri/eye-line";
import ishield from "@iconify-icons/ri/shield-check-line";
import ibuilding from "@iconify-icons/ri/building-line";
import itools from "@iconify-icons/ri/tools-line";
import itimer from "@iconify-icons/ri/timer-line";
import inotify from "@iconify-icons/ri/notification-3-line";
import ipanel from "@iconify-icons/ri/dashboard-fill";
import ilist from "@iconify-icons/ri/list-check";
import iinbox from "@iconify-icons/ri/inbox-line";

import iscreen from "@iconify-icons/ri/computer-line";
import ipalette from "@iconify-icons/ri/palette-line";
import iglobe from "@iconify-icons/ri/global-line";
import ifullscreen from "@iconify-icons/ri/fullscreen-line";
import itick from "@iconify-icons/ri/check-line";
import ireset from "@iconify-icons/ri/arrow-go-back-line";
import ibolt from "@iconify-icons/ri/flashlight-line";

const icons = {
  screen: iscreen,
  palette: ipalette,
  globe: iglobe,
  fullscreen: ifullscreen,
  tick: itick,
  reset: ireset,
  bolt: ibolt,
  grid: igrid,
  home: ihome,
  work: iwork,
  star: istar,
  pinned: ipinned,
  history: ihistory,
  folder: ifolder,
  search: isearch,
  left: ileft,
  right: iright,
  next: inext,
  arrow: iarrow,
  down: idown,
  up: iup,
  link: ilink,
  close: iclose,
  menu: imenu,
  profile: iprofile,
  users: iusers,
  setting: isetting,
  clock: iclock,
  moon: imoon,
  sun: isun,
  edit: iedit,
  spark: ispark,
  filter: ifilter,
  book: ibook,
  view: iview,
  file: ifile,
  stack: istack,
  calendar: icalendar,
  check: icheck,
  add: iadd,
  eye: ieye,
  shield: ishield,
  building: ibuilding,
  tools: itools,
  timer: itimer,
  notify: inotify,
  panel: ipanel,
  list: ilist,
  inbox: iinbox
};
defineProps<{ name: string }>();
</script>

<template>
  <Icon
    class="ws-icon"
    :icon="icons[name as keyof typeof icons] ?? icons.view"
    aria-hidden="true"
  />
</template>
