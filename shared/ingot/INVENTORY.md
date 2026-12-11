# Component laboratory inventory

Imported Ingot components used by the Storybook laboratory. Distinguishes originals, adaptations, and custom work.

| Name | Slug | System | Path | Dependencies | Modifications | Stories | Kind |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Button | button | Loopo primitives | shared/ingot/button.tsx | cx | Axon gradient tokens added in axon.css | Forms and inputs | Ingot original |
| Icon button | icon-button | Loopo primitives | shared/ingot/icon-button.tsx | icons, cx | None | Forms and inputs | Ingot original |
| Badge | badge | Loopo primitives | shared/ingot/badge.tsx | cx | None | Design foundations | Ingot original |
| Delta chip | delta-chip | Loopo primitives | shared/ingot/delta-chip.tsx | cx | None | Design foundations | Ingot original |
| Input | input | Loopo primitives | shared/ingot/input.tsx | icons, cx | None | Forms and inputs; auth fields | Ingot original |
| Search field | search-field | Loopo primitives | shared/ingot/search-field.tsx | icons, cx | None | Forms and inputs | Ingot original |
| Select | select | Loopo primitives | shared/ingot/select.tsx | @base-ui/react, icons, cx | None | Forms and inputs | Ingot original |
| Segmented control | segmented-control | Loopo primitives | shared/ingot/segmented-control.tsx | cx | None | Navigation; charts | Ingot original |
| Tabs | tabs | Loopo primitives | shared/ingot/tabs.tsx | @base-ui/react | None | Navigation | Ingot original |
| Switch | switch | Loopo primitives | shared/ingot/switch.tsx | @base-ui/react | Disabled prop | Forms and inputs | Adapted |
| Checkbox | checkbox | Loopo primitives | shared/ingot/checkbox.tsx | @base-ui/react, icons | Disabled prop | Forms and inputs | Adapted |
| Avatar group | avatar-group | Loopo primitives | shared/ingot/avatar-group.tsx | cx | Axon tint tokens | Design foundations | Adapted |
| Tooltip | tooltip | Loopo primitives | shared/ingot/tooltip.tsx | @base-ui/react | None | Feedback and states | Ingot original |
| Dropdown menu | dropdown-menu | Loopo primitives | shared/ingot/dropdown-menu.tsx | @base-ui/react, icons, cx | None | Feedback and states | Ingot original |
| Dialog | dialog | Loopo primitives | shared/ingot/dialog.tsx | @base-ui/react, icons | None | Feedback and states; motion | Ingot original |
| KPI card | kpi-card | Loopo primitives | shared/ingot/kpi-card.tsx | delta-chip, icons, chart-kit | Positive color set to Axon #17a673 | Charts and analytics | Adapted |
| Ranked list | ranked-list | Loopo primitives | shared/ingot/ranked-list.tsx | chart-kit | Default color set to Axon #0f766e | Charts and analytics | Adapted |
| Data table | data-table | Loopo primitives | shared/ingot/data-table.tsx | badge, checkbox, icons, search-field | Continua columns, filter field | Data tables | Adapted |
| Empty state | empty-state | Loopo primitives | shared/ingot/empty-state.tsx | icons | None | Feedback and states | Ingot original |
| Sidebar nav | sidebar-nav | Loopo primitives | shared/ingot/sidebar-nav.tsx | icons, cx | Brand label Continua | Navigation | Adapted |
| Pill meter | pill-meter | Loopo primitives | shared/ingot/pill-meter.tsx | chart-kit | Default color Axon teal | Loading and skeletons | Adapted |
| Hatch track list | hatch-track-list | Loopo primitives | shared/ingot/hatch-track-list.tsx | chart-kit | Default color Axon teal | Charts and analytics | Adapted |
| Stacked blocks | stacked-blocks | Loopo charts | shared/ingot/stacked-blocks.tsx | chart-kit | Existing Continua colors | Charts and analytics | Adapted |
| Donut | donut | Loopo charts | shared/ingot/donut.tsx | chart-kit | Axon series colors and program labels | Charts and analytics | Adapted |
| Line highlight | line-highlight | Loopo charts | shared/ingot/line-highlight.tsx | chart-kit | Axon teal and caseload labels | Charts and analytics | Adapted |
| Chart kit | chart-kit | foundations | shared/ingot/chart-kit.tsx | none | seededSeries added for line highlight | Charts | Adapted |
| Icons | icons | foundations | shared/ingot/icons.tsx | none | Existing menu icon retained | Design foundations | Adapted |
| Tabs | axon-tabs-73237429 | Axon | shared/ingot/axon/Tabs.tsx | none | Existing role labels | Navigation | Adapted |
| Range menu | axon range menu | Axon | shared/ingot/axon/RangeMenu.tsx | none | Existing cycle labels | Charts and analytics | Adapted |
| Role menu | axon-role-menu-73341525 | Axon | shared/ingot/axon/RoleMenu.tsx | none | Selectable Continua roles | Data tables; founder administration | Adapted |
| Sort menu | axon sort menu | Axon | shared/ingot/axon/SortMenu.tsx | none | Selectable sort and order | Data tables | Adapted |
| Toast | axon-toast-73342585 | Axon | shared/ingot/axon/Toast.tsx | none | Dismiss, undo, Continua copy | Feedback and states | Adapted |
| Settings nav | axon settings nav | Axon | shared/ingot/axon/SettingsNav.tsx | none | Selectable sections | Navigation | Adapted |
| Field environment | axon field environment | Axon | shared/ingot/axon/FieldEnvironment.tsx | none | Selectable options | Forms and inputs | Adapted |
| Sidebar, top bar, search, alert, menus, tables, drawers, modals | axon catalog | Axon | shared/ingot/axon/ | none | Mostly original markup; existing Tabs, RangeMenu, ExceptionsTable, FieldInput, Copilot already adapted | Navigation, tables, feedback, domains | Ingot original / adapted |
| Support chat | mailpulse-support-chat-13834167 | MailPulse | shared/ingot/mailpulse/SupportChat.tsx | none | Send, simulated reply, close, Axon colors | AI and conversational interfaces | Adapted |
| Composer, messages, chat header | mailpulse chat pieces | MailPulse | shared/ingot/mailpulse/ | none | Original markup retained for comparison | Imported; chat demo uses SupportChat | Ingot original |
| Chat panel support | loopo-chat-panel-support-18964161 | Loopo | shared/ingot/loopo/ChatPanelSupport.tsx | none | Original markup | AI and conversational interfaces | Ingot original |
| Pagination | loopo-pagination-18946580 | Loopo | shared/ingot/loopo/Pagination.tsx | none | Page changes and Continua copy | Navigation | Adapted |
| Notifications popover | loopo notifications | Loopo | shared/ingot/loopo/NotificationsPopover.tsx | none | Original markup | Feedback and states | Ingot original |
| Command palette | loopo command palette | Loopo | shared/ingot/loopo/CommandPalette.tsx | none | Original markup | Proposed screen compositions | Ingot original |
| Permissions matrix | loopo-permissions-matrix-18965593 | Loopo | shared/ingot/loopo/PermissionsMatrix.tsx | none | Original markup | Founder administration | Ingot original |
| Upload evidence | abotix-upload-evidence-826280 | Abotix | shared/ingot/abotix/UploadEvidence.tsx | Progress, EmptyState, Badge | Transcript states and file selection | Document management | Adapted |
| Progress | hue-progress-2319061 | Hue | shared/ingot/hue/Progress.tsx | none | Value prop, Geist, Axon green | Loading and skeletons | Adapted |
| File | hue-file-2357794 | Hue | shared/ingot/hue/File.tsx | none | Replace opens a file picker | Document management | Adapted |
| Radio card | vigil-radio-card-68214 | Vigil | shared/ingot/vigil/RadioCard.tsx | none | Selection and Axon colors | Forms and inputs | Adapted |
| Approval denied | auton-approval-denied-16941527 | Auton | shared/ingot/auton/ApprovalDenied.tsx | none | Original markup | Feedback and states | Ingot original |
| Calendar | auton-calendar-16941433 | Auton | shared/ingot/auton/Calendar.tsx | none | Original markup | Forms and inputs | Ingot original |
| Empty state | auton-empty-state-16933505 | Auton | shared/ingot/auton/EmptyState.tsx | none | Original markup | Feedback and states | Ingot original |
| Progress | veriq-progress-6625359 | Veriq | shared/ingot/veriq/Progress.tsx | none | Original markup | Loading and skeletons | Ingot original |
| Auth field and button | Input and Button | Loopo primitives | apps/web/components/auth/fields.tsx | Input, Button | Homemade controls now render Ingot Input and Button | Auth stories | Adapted |
| Status panel | Empty state and Badge | Loopo primitives | apps/web/components/auth/status-panel.tsx | EmptyState, Badge | Homemade panel now composes Ingot state components | Auth stories | Adapted |

No custom primitive was added. Skeleton, accordion, and textarea are catalog gaps.
