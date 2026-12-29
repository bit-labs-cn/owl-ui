import type { OwlButtonIntent } from "../../../ui/contracts/button";
import AddLine from "@iconify-icons/ri/add-line";
import AlarmWarningLine from "@iconify-icons/ri/alarm-warning-line";
import ArrowDownSLine from "@iconify-icons/ri/arrow-down-s-line";
import ArrowGoBackLine from "@iconify-icons/ri/arrow-go-back-line";
import ArrowLeftLine from "@iconify-icons/ri/arrow-left-line";
import ArrowUpSLine from "@iconify-icons/ri/arrow-up-s-line";
import BracesLine from "@iconify-icons/ri/braces-line";
import Building4Line from "@iconify-icons/ri/building-4-line";
import CalculatorLine from "@iconify-icons/ri/calculator-line";
import CalendarEventLine from "@iconify-icons/ri/calendar-event-line";
import CalendarScheduleLine from "@iconify-icons/ri/calendar-schedule-line";
import CheckDoubleLine from "@iconify-icons/ri/check-double-line";
import CheckLine from "@iconify-icons/ri/check-line";
import CheckboxCircleLine from "@iconify-icons/ri/checkbox-circle-line";
import CloseCircleLine from "@iconify-icons/ri/close-circle-line";
import CloseLine from "@iconify-icons/ri/close-line";
import CodeLine from "@iconify-icons/ri/code-line";
import CodeSSlashLine from "@iconify-icons/ri/code-s-slash-line";
import CursorLine from "@iconify-icons/ri/cursor-line";
import DeleteBin6Line from "@iconify-icons/ri/delete-bin-6-line";
import DeleteBinLine from "@iconify-icons/ri/delete-bin-line";
import Download2Line from "@iconify-icons/ri/download-2-line";
import DownloadCloud2Line from "@iconify-icons/ri/download-cloud-2-line";
import DraftLine from "@iconify-icons/ri/draft-line";
import EditLine from "@iconify-icons/ri/edit-line";
import EraserLine from "@iconify-icons/ri/eraser-line";
import EyeLine from "@iconify-icons/ri/eye-line";
import EyeOffLine from "@iconify-icons/ri/eye-off-line";
import FileAddLine from "@iconify-icons/ri/file-add-line";
import FileCodeLine from "@iconify-icons/ri/file-code-line";
import FileCopyLine from "@iconify-icons/ri/file-copy-line";
import FileList3Line from "@iconify-icons/ri/file-list-3-line";
import FileZipLine from "@iconify-icons/ri/file-zip-line";
import FolderAddLine from "@iconify-icons/ri/folder-add-line";
import FolderOpenLine from "@iconify-icons/ri/folder-open-line";
import ForbidLine from "@iconify-icons/ri/forbid-line";
import FullscreenLine from "@iconify-icons/ri/fullscreen-line";
import GroupLine from "@iconify-icons/ri/group-line";
import HistoryLine from "@iconify-icons/ri/history-line";
import Home4Line from "@iconify-icons/ri/home-4-line";
import ImageEditLine from "@iconify-icons/ri/image-edit-line";
import Key2Line from "@iconify-icons/ri/key-2-line";
import LayoutGridLine from "@iconify-icons/ri/layout-grid-line";
import Link from "@iconify-icons/ri/link";
import LinkUnlink from "@iconify-icons/ri/link-unlink";
import ListCheck2 from "@iconify-icons/ri/list-check-2";
import LockPasswordLine from "@iconify-icons/ri/lock-password-line";
import LoginBoxLine from "@iconify-icons/ri/login-box-line";
import LogoutCircleRLine from "@iconify-icons/ri/logout-circle-r-line";
import MagicLine from "@iconify-icons/ri/magic-line";
import MailOpenLine from "@iconify-icons/ri/mail-open-line";
import MapPinLine from "@iconify-icons/ri/map-pin-line";
import MapPinUserLine from "@iconify-icons/ri/map-pin-user-line";
import Message2Line from "@iconify-icons/ri/message-2-line";
import MoreLine from "@iconify-icons/ri/more-line";
import PauseCircleLine from "@iconify-icons/ri/pause-circle-line";
import PhoneLine from "@iconify-icons/ri/phone-line";
import PlayCircleLine from "@iconify-icons/ri/play-circle-line";
import PrinterLine from "@iconify-icons/ri/printer-line";
import QrCodeLine from "@iconify-icons/ri/qr-code-line";
import QuillPenLine from "@iconify-icons/ri/quill-pen-line";
import RadarLine from "@iconify-icons/ri/radar-line";
import RefreshLine from "@iconify-icons/ri/refresh-line";
import RestartLine from "@iconify-icons/ri/restart-line";
import SaveLine from "@iconify-icons/ri/save-line";
import SearchLine from "@iconify-icons/ri/search-line";
import SendPlaneLine from "@iconify-icons/ri/send-plane-line";
import ShieldCheckLine from "@iconify-icons/ri/shield-check-line";
import ShieldUserLine from "@iconify-icons/ri/shield-user-line";
import StarLine from "@iconify-icons/ri/star-line";
import TimeLine from "@iconify-icons/ri/time-line";
import ToolsLine from "@iconify-icons/ri/tools-line";
import Upload2Line from "@iconify-icons/ri/upload-2-line";
import UploadCloud2Line from "@iconify-icons/ri/upload-cloud-2-line";
import UserAddLine from "@iconify-icons/ri/user-add-line";
import UserFollowLine from "@iconify-icons/ri/user-follow-line";
import ZoomInLine from "@iconify-icons/ri/zoom-in-line";
import ZoomOutLine from "@iconify-icons/ri/zoom-out-line";

type ButtonTone = "brand" | "success" | "transfer" | "category" | "warning" | "danger" | "neutral";

/** 动作由调用方指定，布局集中选择离线图标和颜色。 */
export const buttonIntents = {
  add: { tone: "brand", icon: AddLine },
  edit: { tone: "brand", icon: EditLine },
  search: { tone: "brand", icon: SearchLine },
  view: { tone: "brand", icon: EyeLine },
  login: { tone: "brand", icon: LoginBoxLine },
  home: { tone: "brand", icon: Home4Line },
  confirm: { tone: "brand", icon: CheckLine },
  send: { tone: "brand", icon: SendPlaneLine },
  location: { tone: "brand", icon: MapPinLine },
  checkin: { tone: "brand", icon: MapPinUserLine },
  register: { tone: "brand", icon: FileAddLine },
  handle: { tone: "brand", icon: FileList3Line },
  link: { tone: "brand", icon: Link },
  createFolder: { tone: "brand", icon: FolderAddLine },
  contact: { tone: "brand", icon: PhoneLine },
  saveDraft: { tone: "brand", icon: DraftLine },
  apply: { tone: "brand", icon: CheckLine },
  decode: { tone: "brand", icon: CodeSSlashLine },
  encode: { tone: "brand", icon: CodeLine },
  time: { tone: "brand", icon: TimeLine },
  calculate: { tone: "brand", icon: CalculatorLine },
  print: { tone: "brand", icon: PrinterLine },
  fit: { tone: "brand", icon: FullscreenLine },
  zoomIn: { tone: "brand", icon: ZoomInLine },
  zoomOut: { tone: "brand", icon: ZoomOutLine },
  save: { tone: "success", icon: SaveLine },
  enable: { tone: "success", icon: PlayCircleLine },
  finish: { tone: "success", icon: CheckboxCircleLine },
  publish: { tone: "success", icon: SendPlaneLine },
  accept: { tone: "success", icon: UserFollowLine },
  read: { tone: "success", icon: MailOpenLine },
  checkAll: { tone: "success", icon: CheckDoubleLine },
  import: { tone: "transfer", icon: Upload2Line },
  upload: { tone: "transfer", icon: UploadCloud2Line },
  export: { tone: "transfer", icon: Download2Line },
  download: { tone: "transfer", icon: DownloadCloud2Line },
  copy: { tone: "transfer", icon: FileCopyLine },
  refresh: { tone: "transfer", icon: RefreshLine },
  archive: { tone: "transfer", icon: FolderOpenLine },
  preview: { tone: "transfer", icon: EyeLine },
  qr: { tone: "transfer", icon: QrCodeLine },
  sign: { tone: "transfer", icon: QuillPenLine },
  avatar: { tone: "transfer", icon: ImageEditLine },
  categories: { tone: "category", icon: LayoutGridLine },
  permissions: { tone: "category", icon: Key2Line },
  role: { tone: "category", icon: ShieldUserLine },
  members: { tone: "category", icon: GroupLine },
  assign: { tone: "category", icon: UserAddLine },
  schedule: { tone: "category", icon: CalendarScheduleLine },
  generate: { tone: "category", icon: MagicLine },
  history: { tone: "category", icon: HistoryLine },
  checklist: { tone: "category", icon: ListCheck2 },
  select: { tone: "category", icon: CursorLine },
  format: { tone: "category", icon: FileCodeLine },
  compress: { tone: "category", icon: FileZipLine },
  organization: { tone: "category", icon: Building4Line },
  inspect: { tone: "category", icon: RadarLine },
  data: { tone: "category", icon: BracesLine },
  review: { tone: "warning", icon: ShieldCheckLine },
  retry: { tone: "warning", icon: RestartLine },
  resetSecret: { tone: "warning", icon: LockPasswordLine },
  disable: { tone: "warning", icon: PauseCircleLine },
  clear: { tone: "warning", icon: EraserLine },
  default: { tone: "warning", icon: StarLine },
  backfill: { tone: "warning", icon: CalendarEventLine },
  repair: { tone: "warning", icon: ToolsLine },
  notify: { tone: "warning", icon: Message2Line },
  delete: { tone: "danger", icon: DeleteBin6Line },
  remove: { tone: "danger", icon: DeleteBinLine },
  revoke: { tone: "danger", icon: ForbidLine },
  reject: { tone: "danger", icon: ArrowGoBackLine },
  logout: { tone: "danger", icon: LogoutCircleRLine },
  unlink: { tone: "danger", icon: LinkUnlink },
  cancelTask: { tone: "danger", icon: CloseCircleLine },
  rescue: { tone: "danger", icon: AlarmWarningLine },
  cancel: { tone: "neutral", icon: CloseLine },
  close: { tone: "neutral", icon: CloseLine },
  reset: { tone: "neutral", icon: RestartLine },
  back: { tone: "neutral", icon: ArrowLeftLine },
  more: { tone: "neutral", icon: MoreLine },
  ignore: { tone: "neutral", icon: EyeOffLine },
  collapse: { tone: "neutral", icon: ArrowUpSLine },
  expand: { tone: "neutral", icon: ArrowDownSLine }
} satisfies Record<OwlButtonIntent, { tone: ButtonTone; icon: typeof AddLine }>;
