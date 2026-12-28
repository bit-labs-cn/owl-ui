import { addIcon } from "@iconify/vue/dist/offline";
import Users from "@iconify-icons/ri/group-line";
import Team from "@iconify-icons/ri/team-line";
import Role from "@iconify-icons/ri/shield-user-line";
import Pending from "@iconify-icons/ri/time-line";
import Paused from "@iconify-icons/ri/pause-circle-line";
import Running from "@iconify-icons/ri/play-circle-line";
import Schedule from "@iconify-icons/ri/calendar-schedule-line";
import Calendar from "@iconify-icons/ri/calendar-check-line";
import Document from "@iconify-icons/ri/file-list-3-line";
import Inherited from "@iconify-icons/ri/git-branch-line";
import NewItem from "@iconify-icons/ri/add-circle-line";
import Checklist from "@iconify-icons/ri/list-check-2";
import Lollipop from "@iconify-icons/ep/lollipop";
import HomeFilled from "@iconify-icons/ep/home-filled";
import Send from "@iconify-icons/ri/send-plane-line";
import Success from "@iconify-icons/ri/checkbox-circle-line";
import Failure from "@iconify-icons/ri/close-circle-line";
import Delivered from "@iconify-icons/ri/mail-check-line";
import Wallet from "@iconify-icons/ri/wallet-3-line";
import Chart from "@iconify-icons/ri/bar-chart-2-line";
import Refresh from "@iconify-icons/ri/refresh-line";
import Search from "@iconify-icons/ri/search-line";
import Add from "@iconify-icons/ri/add-line";
import InformationLine from "@iconify-icons/ri/information-line";

/** 工具栏与菜单共用的图标随布局打包，内网也可以使用。 */
export const localIcons = {
  "ri:group-line": Users,
  "ri:team-line": Team,
  "ri:shield-user-line": Role,
  "ri:time-line": Pending,
  "ri:pause-circle-line": Paused,
  "ri:play-circle-line": Running,
  "ri:calendar-schedule-line": Schedule,
  "ri:calendar-check-line": Calendar,
  "ri:file-list-3-line": Document,
  "ri:git-branch-line": Inherited,
  "ri:add-circle-line": NewItem,
  "ri:list-check-2": Checklist,
  "ep:lollipop": Lollipop,
  "ep:home-filled": HomeFilled,
  "ri:send-plane-line": Send,
  "ri:checkbox-circle-line": Success,
  "ri:close-circle-line": Failure,
  "ri:mail-check-line": Delivered,
  "ri:wallet-3-line": Wallet,
  "ri:bar-chart-2-line": Chart,
  "ri:refresh-line": Refresh,
  "ri:search-line": Search,
  "ri:add-line": Add,
  "ri:information-line": InformationLine
};

for (const [name, icon] of Object.entries(localIcons)) addIcon(name, icon);
