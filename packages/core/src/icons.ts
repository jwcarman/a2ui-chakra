import type {ComponentType} from 'react';
import type {z} from 'zod';
import type {IconApi} from '@a2ui/web_core/catalogs/basic/v1';
import {
  LuArrowLeft, LuArrowRight, LuBell, LuBellOff, LuCalendar, LuCalendarDays, LuCamera, LuCheck, LuCircle, LuCircleAlert, LuCircleHelp, LuCircleUser, LuCreditCard,
  LuDownload, LuEllipsis, LuEllipsisVertical, LuEye, LuEyeOff, LuFastForward, LuFolder, LuHeart, LuHeartOff, LuHouse, LuImage, LuInfo,
  LuLock, LuLockOpen, LuMail, LuMapPin, LuMenu, LuPaperclip, LuPause, LuPencil, LuPhone, LuPlay, LuPlus, LuPrinter, LuRefreshCw,
  LuRewind, LuSearch, LuSend, LuSettings, LuShare2, LuShoppingCart, LuSkipBack, LuSkipForward, LuSquare, LuStar, LuStarHalf, LuTrash2,
  LuTriangleAlert, LuUpload, LuUser, LuVolume, LuVolume1, LuVolume2, LuVolumeOff, LuX,
} from 'react-icons/lu';

/** The names the basic catalog's Icon accepts (the enum half of its `name`; SVG paths and bindings are not names). */
export type IconName = Extract<z.input<typeof IconApi.schema>['name'], string>;

export type IconComponent = ComponentType<{size?: number | string; 'aria-label'?: string; 'aria-hidden'?: boolean}>;

/** One component per catalog icon name, plus `fallback` for anything unknown. */
export type IconSet = Record<IconName | 'fallback', IconComponent>;

export const LUCIDE_ICONS: IconSet = {
  accountCircle: LuCircleUser, add: LuPlus, arrowBack: LuArrowLeft, arrowForward: LuArrowRight, attachFile: LuPaperclip, calendarToday: LuCalendar,
  call: LuPhone, camera: LuCamera, check: LuCheck, close: LuX, delete: LuTrash2, download: LuDownload, edit: LuPencil, event: LuCalendarDays,
  error: LuCircleAlert, fastForward: LuFastForward, favorite: LuHeart, favoriteOff: LuHeartOff, folder: LuFolder, help: LuCircleHelp, home: LuHouse,
  info: LuInfo, locationOn: LuMapPin, lock: LuLock, lockOpen: LuLockOpen, mail: LuMail, menu: LuMenu, moreVert: LuEllipsisVertical, moreHoriz: LuEllipsis,
  notificationsOff: LuBellOff, notifications: LuBell, pause: LuPause, payment: LuCreditCard, person: LuUser, phone: LuPhone, photo: LuImage, play: LuPlay,
  print: LuPrinter, refresh: LuRefreshCw, rewind: LuRewind, search: LuSearch, send: LuSend, settings: LuSettings, share: LuShare2, shoppingCart: LuShoppingCart,
  skipNext: LuSkipForward, skipPrevious: LuSkipBack, star: LuStar, starHalf: LuStarHalf, starOff: LuStar, stop: LuSquare, upload: LuUpload, visibility: LuEye,
  visibilityOff: LuEyeOff, volumeDown: LuVolume1, volumeMute: LuVolume, volumeOff: LuVolumeOff, volumeUp: LuVolume2, warning: LuTriangleAlert,
  fallback: LuCircle,
};
