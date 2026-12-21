# FALIZ · Rà soát shadcn/ui

> **Sau chuẩn hóa:** Đã chuyển nút, trường nhập, lựa chọn, tab lớp học, menu và hộp thoại sang UI chung. Giữ input file cho camera/upload của Moments. Các bảng và số dòng bên dưới là ảnh chụp **trước** thay đổi, không phải danh sách việc còn tồn đọng.

Theo [cấu hình](./components.json), bộ dùng chung là [components/ui](./components/ui/). Quét cú pháp 105 file JSX/TSX, gồm 15 file thư viện và 90 file bên ngoài. Bỏ qua thư mục phụ thuộc, .git và .next. Không sửa giao diện.

**Ưu tiên:** nút và ô nhập trong Moments, chat, đăng nhập; hai div có onClick ở Explore; sau đó Tabs lớp học và các card. Dialog, Avatar, Checkbox, DropdownMenu, RadioGroup chưa có trong bộ chung. Không cần thay mọi div, biểu đồ, form HTML hay control camera.

Mỗi file xuất hiện một lần. Có route = có đường import tĩnh từ page/layout trong app, không đảm bảo mọi nhánh được render. Cột UI là import trực tiếp; dùng màu Tailwind chung không đồng nghĩa dùng component chung. Liệt kê thẻ JSX, không tính comment; số dòng lặp là nhiều thẻ trên cùng dòng. Phân loại không chứng nhận toàn bộ style hoặc accessibility.

## Đang nối với route · không dùng bộ chung, có điều khiển tự dựng (13)

| File | Component : dòng | Route | UI trực tiếp | JSX riêng : dòng | Nhận xét |
|---|---|---|---|---|---|
| [components/common/ai-agent/AiPanel.tsx](<./components/common/ai-agent/AiPanel.tsx>) | AiPanel:3 | Có | — | button: 11; input: 33 | Button + Input |
| [components/layout/right-chat-rail.tsx](<./components/layout/right-chat-rail.tsx>) | RightChatRail:16, RailBlock:72, ChatAvatar:100 | Có | — | button: 40, 49, 53, 87, 92 | Button, Avatar; giữ bố cục rail |
| [components/layout/top-action.tsx](<./components/layout/top-action.tsx>) | TopActions:12 | Có | — | details: 48, 71; button: 54, 60, 63, 66, 82 | Button + Popover hoặc DropdownMenu |
| [modules/landing/landing-page.tsx](<./modules/landing/landing-page.tsx>) | LandingPage:33 | Có | — | button: 55, 55, 55, 63, 63, 63; details: 65 | Giữ marker bản đồ riêng; xem lại nút menu |
| [modules/member/classes/components/explore/category-card.tsx](<./modules/member/classes/components/explore/category-card.tsx>) | ClassCard:7 | Có | — | button: 28 | Button + Card |
| [modules/member/classes/components/tabs/classes-tabs.tsx](<./modules/member/classes/components/tabs/classes-tabs.tsx>) | ClassesTabs:7 | Có | — | button: 14, 25 | Tabs |
| [modules/member/explore/components/ExcersiceCard.tsx](<./modules/member/explore/components/ExcersiceCard.tsx>) | ExerciseCard:10 | Có | — | div: 23 | Nên dùng button để hỗ trợ bàn phím |
| [modules/member/explore/components/SearchBar.tsx](<./modules/member/explore/components/SearchBar.tsx>) | SearchBar:1 | Có | — | input: 3 | Input |
| [modules/member/explore/components/SuggestedList.tsx](<./modules/member/explore/components/SuggestedList.tsx>) | SuggestedList:11 | Có | — | div: 22 | Nên dùng button để hỗ trợ bàn phím |
| [modules/member/feeds/components/FeedHeader.tsx](<./modules/member/feeds/components/FeedHeader.tsx>) | FeedHeader:1 | Có | — | button: 10, 16, 17, 18 |  |
| [modules/member/feeds/components/PostActions.tsx](<./modules/member/feeds/components/PostActions.tsx>) | PostActions:12 | Có | — | button: 20, 33, 40 |  |
| [modules/member/home/components/DailySummary.tsx](<./modules/member/home/components/DailySummary.tsx>) | DailySummary:15 | Có | — | button: 63, 65 | Button tăng/giảm |
| [modules/member/home/FloatingMoments.tsx](<./modules/member/home/FloatingMoments.tsx>) | FloatingMoments:39, Moments:44 | Có | — | button: 107, 109, 115, 120, 122, 155, 160, 166, 171, 180, 182, 186, 189, 190, 195; dialog: 118; form: 125, 173; input: 141, 153, 179; select: 152, 154, 165 | Button, Input, Select; giữ xếp thẻ, camera và animation riêng |

## Đang nối với route · dùng xen kẽ (4)

| File | Component : dòng | Route | UI trực tiếp | JSX riêng : dòng | Nhận xét |
|---|---|---|---|---|---|
| [app/\[locale\]/(auth)/login/components/login-form.tsx](<./app/[locale]/(auth)/login/components/login-form.tsx>) | LoginForm:16 | Có | button | form: 55; input: 57, 62, 69; button: 63, 77, 85 | Input + Button; checkbox cần primitive riêng |
| [modules/member/explore/components/ExerciseModal.tsx](<./modules/member/explore/components/ExerciseModal.tsx>) | ExerciseModal:5 | Có | button | — | Modal div tại dòng 20; Button đóng đã dùng chung |
| [modules/member/home/WorkoutShedule.tsx](<./modules/member/home/WorkoutShedule.tsx>) | WorkoutSchedule:36, ExerciseProgressCard:107 | Có | card, button, progress | button: 127 | Nút mở bài tập còn tự dựng |
| [modules/member/profile/components/FitnessGoal.tsx](<./modules/member/profile/components/FitnessGoal.tsx>) | FitnessGoals:8 | Có | button | button: 104; input: 119 | Button chọn mục tiêu + Input; thanh tiến độ riêng |

## Có điều khiển hoặc wrapper riêng · chưa thấy route gọi (10)

| File | Component : dòng | Route | UI trực tiếp | JSX riêng : dòng | Nhận xét |
|---|---|---|---|---|---|
| [components/common/ai-agent/AiFloatingButton.tsx](<./components/common/ai-agent/AiFloatingButton.tsx>) | AiFloatingButton:7 | — | — | button: 13 |  |
| [components/common/glass-button.tsx](<./components/common/glass-button.tsx>) | ActionButton:3 | — | — | — | Button trực tiếp từ Base UI |
| [components/common/gradient-badge.tsx](<./components/common/gradient-badge.tsx>) | GradientBadge:5 | — | — | — | Đối chiếu Badge |
| [components/common/gradient-button.tsx](<./components/common/gradient-button.tsx>) | GradientButton:7 | — | — | — | Surface dựng div, không phải button |
| [components/common/gradient-card.tsx](<./components/common/gradient-card.tsx>) | GradientCard:3 | — | — | — | Đối chiếu Card |
| [components/common/surface.tsx](<./components/common/surface.tsx>) | Surface:5 | — | — | — | Surface tùy biến |
| [modules/member/classes/components/class-calendar.tsx](<./modules/member/classes/components/class-calendar.tsx>) | ClassCalendar:5 | — | — | input: 13 |  |
| [modules/member/feeds/components/CreatePost.tsx](<./modules/member/feeds/components/CreatePost.tsx>) | CreatePost:1 | — | — | input: 6; button: 13, 14, 15 |  |
| [modules/member/home/PromotionCard.tsx](<./modules/member/home/PromotionCard.tsx>) | PromoCarousel:23 | — | — | div: 60 |  |
| [modules/member/membership/components/checkout-page.tsx](<./modules/member/membership/components/checkout-page.tsx>) | CheckoutPage:8 | — | button | input: 69, 106, 110, 114 | Input mã giảm giá; radio cần RadioGroup |

## Không thấy phụ thuộc UI chung · còn lại (39)

| File | Component : dòng | Route | UI trực tiếp | JSX riêng : dòng | Nhận xét |
|---|---|---|---|---|---|
| [app/layout.tsx](<./app/layout.tsx>) | RootLayout:25 | Có | — | — |  |
| [app/page.tsx](<./app/page.tsx>) | Home:4 | Có | — | — |  |
| [app/\[locale\]/(auth)/forgot-password/page.tsx](<./app/[locale]/(auth)/forgot-password/page.tsx>) | Page:7 | Có | — | — |  |
| [app/\[locale\]/(auth)/login/auth-card.tsx](<./app/[locale]/(auth)/login/auth-card.tsx>) | AuthCard:5 | Có | — | — | Khung đăng nhập riêng; cân nhắc Card |
| [app/\[locale\]/(auth)/register/page.tsx](<./app/[locale]/(auth)/register/page.tsx>) | Page:7 | Có | — | — |  |
| [app/\[locale\]/(main)/classes/page.tsx](<./app/[locale]/(main)/classes/page.tsx>) | ClassesPage:4 | Có | — | — |  |
| [app/\[locale\]/layout.tsx](<./app/[locale]/layout.tsx>) | LocaleLayout:5 | Có | — | — |  |
| [components/common/form/form.tsx](<./components/common/form/form.tsx>) | Form:13 | — | — | form: 22 |  |
| [components/layout/logo.tsx](<./components/layout/logo.tsx>) | LogoLiquid:5 | Có | — | — |  |
| [context/sidebar-context.tsx](<./context/sidebar-context.tsx>) | SidebarProvider:10 | Có | — | — |  |
| [i18n/I18nProvider.tsx](<./i18n/I18nProvider.tsx>) | I18nProvider:8 | Có | — | — |  |
| [modules/admin/home/page.tsx](<./modules/admin/home/page.tsx>) | — | — | — | — |  |
| [modules/admin/layout.tsx](<./modules/admin/layout.tsx>) | — | — | — | — |  |
| [modules/chat/page.tsx](<./modules/chat/page.tsx>) | ChatSidebar:5, Section:31, ChatItemRow:46 | — | — | — |  |
| [modules/member/classes/components/calendar/class-event-card.tsx](<./modules/member/classes/components/calendar/class-event-card.tsx>) | ClassEventCard:1 | Có | — | — |  |
| [modules/member/classes/components/calendar/weekly-calendar.tsx](<./modules/member/classes/components/calendar/weekly-calendar.tsx>) | WeeklyCalendar:16 | Có | — | — |  |
| [modules/member/classes/components/explore/category-list.tsx](<./modules/member/classes/components/explore/category-list.tsx>) | ClassList:7 | Có | — | — |  |
| [modules/member/explore/components/ExploreGrid.tsx](<./modules/member/explore/components/ExploreGrid.tsx>) | ExploreGrid:9 | Có | — | — |  |
| [modules/member/feeds/components/FeedList.tsx](<./modules/member/feeds/components/FeedList.tsx>) | FeedList:7 | Có | — | — |  |
| [modules/member/feeds/components/PostCard.tsx](<./modules/member/feeds/components/PostCard.tsx>) | PostCard:7 | Có | — | — | Card tự dựng |
| [modules/member/feeds/components/StoryItem.tsx](<./modules/member/feeds/components/StoryItem.tsx>) | — | — | — | — |  |
| [modules/member/home/components/ExerciseThumbnail.tsx](<./modules/member/home/components/ExerciseThumbnail.tsx>) | ExerciseThumbnail:14 | Có | — | — |  |
| [modules/member/home/components/HeroCard.tsx](<./modules/member/home/components/HeroCard.tsx>) | Hero:11 | Có | — | — |  |
| [modules/member/home/components/StatsSection/index.tsx](<./modules/member/home/components/StatsSection/index.tsx>) | AnalysisSection:6 | Có | — | — |  |
| [modules/member/home/components/StatsSection/StatsOverview.tsx](<./modules/member/home/components/StatsSection/StatsOverview.tsx>) | GoalRadarChart:15 | Có | — | — |  |
| [modules/member/home/components/StatsSection/StreakCard.tsx](<./modules/member/home/components/StatsSection/StreakCard.tsx>) | StreakCard:23 | Có | — | — |  |
| [modules/member/home/CurrentBranch.tsx](<./modules/member/home/CurrentBranch.tsx>) | CurrentBranch:18 | Có | — | — |  |
| [modules/member/home/DenseChart.tsx](<./modules/member/home/DenseChart.tsx>) | GymCrowd24hChart:16 | — | — | — |  |
| [modules/member/home/ExcerciseItem.tsx](<./modules/member/home/ExcerciseItem.tsx>) | — | — | — | — |  |
| [modules/member/home/RecommendedList.tsx](<./modules/member/home/RecommendedList.tsx>) | RecommendList:1 | — | — | — |  |
| [modules/member/home/TodayClassCard.tsx](<./modules/member/home/TodayClassCard.tsx>) | TodayClassesCard:24 | Có | — | — |  |
| [modules/member/home/WorkoutToday.tsx](<./modules/member/home/WorkoutToday.tsx>) | WorkoutToday:1 | — | — | — |  |
| [modules/member/membership/components/transaction-history.tsx](<./modules/member/membership/components/transaction-history.tsx>) | TransactionHistory:9, UsageHistory:43 | Có | — | — |  |
| [modules/member/profile/components/PersonalInfo.tsx](<./modules/member/profile/components/PersonalInfo.tsx>) | InfoItem:5, PersonalInfo:20 | Có | — | — |  |
| [modules/member/profile/components/ProfileHeader.tsx](<./modules/member/profile/components/ProfileHeader.tsx>) | — | — | — | — |  |
| [modules/trainer/home/page.tsx](<./modules/trainer/home/page.tsx>) | — | — | — | — |  |
| [modules/trainer/layout.tsx](<./modules/trainer/layout.tsx>) | — | — | — | — |  |
| [providers/query-providers.tsx](<./providers/query-providers.tsx>) | QueryProvider:7 | Có | — | — |  |
| [theme/theme-provider.tsx](<./theme/theme-provider.tsx>) | ThemeProvider:21, ThemeVariantProvider:34 | Có | — | — |  |

## Chỉ dùng gián tiếp qua component con (8)

| File | Component : dòng | Route | UI trực tiếp | JSX riêng : dòng | Nhận xét |
|---|---|---|---|---|---|
| [app/\[locale\]/(auth)/login/page.tsx](<./app/[locale]/(auth)/login/page.tsx>) | LoginPage:14 | Có | — | — |  |
| [app/\[locale\]/(main)/explore/page.tsx](<./app/[locale]/(main)/explore/page.tsx>) | ExplorePage:10 | Có | — | — |  |
| [app/\[locale\]/(main)/feeds/page.tsx](<./app/[locale]/(main)/feeds/page.tsx>) | FeedPage:5 | Có | — | — |  |
| [app/\[locale\]/(main)/home/page.tsx](<./app/[locale]/(main)/home/page.tsx>) | HomePage:42 | Có | — | — |  |
| [app/\[locale\]/(main)/layout.tsx](<./app/[locale]/(main)/layout.tsx>) | MainLayout:4 | Có | — | — |  |
| [components/layout/dashboard-layout.tsx](<./components/layout/dashboard-layout.tsx>) | DashboardLayout:9 | Có | — | — |  |
| [modules/member/home/dashboard.tsx](<./modules/member/home/dashboard.tsx>) | DashboardHome:6 | Có | — | — |  |
| [modules/member/home/page.tsx](<./modules/member/home/page.tsx>) | MemberHome:8 | Có | — | — | Ghép dashboard, không cần đổi grid |

## Import trực tiếp · còn lại (16)

| File | Component : dòng | Route | UI trực tiếp | JSX riêng : dòng | Nhận xét |
|---|---|---|---|---|---|
| [app/\[locale\]/(main)/membership/page.tsx](<./app/[locale]/(main)/membership/page.tsx>) | MembershipPage:48 | Có | tabs | — |  |
| [app/\[locale\]/(main)/profile/page.tsx](<./app/[locale]/(main)/profile/page.tsx>) | ProfilePage:7 | Có | button | — |  |
| [components/common/form/form-date-picker.tsx](<./components/common/form/form-date-picker.tsx>) | FormDatePicker:25 | — | form, calendar | — |  |
| [components/common/form/form-input.tsx](<./components/common/form/form-input.tsx>) | FormInput:27 | — | form, input | — |  |
| [components/common/form/form-select.tsx](<./components/common/form/form-select.tsx>) | FormComboboxInfinite:42 | — | form, combobox | — |  |
| [components/layout/header.tsx](<./components/layout/header.tsx>) | Header:17 | — | icon-button | — |  |
| [components/layout/sidebar.tsx](<./components/layout/sidebar.tsx>) | Sidebar:35, SidebarRole:86 | Có | button | — |  |
| [modules/member/components/current-plan-card.tsx](<./modules/member/components/current-plan-card.tsx>) | CurrentPlanCard:3 | Có | button | — |  |
| [modules/member/feeds/components/StoryList.tsx](<./modules/member/feeds/components/StoryList.tsx>) | StoryRow:7 | Có | button | — |  |
| [modules/member/home/Calendar.tsx](<./modules/member/home/Calendar.tsx>) | CalendarPopover:13 | — | button, calendar, popover | — |  |
| [modules/member/home/CrowdCard.tsx](<./modules/member/home/CrowdCard.tsx>) | GymStatusCard:11 | — | card, select | — |  |
| [modules/member/membership/components/membership-card.tsx](<./modules/member/membership/components/membership-card.tsx>) | CurrentMembershipCard:36 | Có | badge, button, progress | — |  |
| [modules/member/membership/components/promotion-card.tsx](<./modules/member/membership/components/promotion-card.tsx>) | PersonalPromotionCard:12 | Có | button | — |  |
| [modules/member/membership/components/recommended-plan.tsx](<./modules/member/membership/components/recommended-plan.tsx>) | RecommendedPlans:13 | Có | button, badge | — |  |
| [modules/member/membership/components/success-page.tsx](<./modules/member/membership/components/success-page.tsx>) | SuccessPage:6 | — | button | — |  |
| [modules/member/profile/components/ProfileTabs.tsx](<./modules/member/profile/components/ProfileTabs.tsx>) | ProfileTabs:8 | Có | tabs | — |  |

## Thư viện chung

- [badge.tsx](./components/ui/badge.tsx) — có đường import từ route
- [button.tsx](./components/ui/button.tsx) — có đường import từ route
- [calendar.tsx](./components/ui/calendar.tsx) — chưa thấy đường import từ route
- [card.tsx](./components/ui/card.tsx) — có đường import từ route
- [combobox.tsx](./components/ui/combobox.tsx) — chưa thấy đường import từ route
- [form.tsx](./components/ui/form.tsx) — chưa thấy đường import từ route
- [icon-button.tsx](./components/ui/icon-button.tsx) — chưa thấy đường import từ route
- [input-group.tsx](./components/ui/input-group.tsx) — chưa thấy đường import từ route
- [input.tsx](./components/ui/input.tsx) — chưa thấy đường import từ route
- [popover.tsx](./components/ui/popover.tsx) — chưa thấy đường import từ route
- [progress.tsx](./components/ui/progress.tsx) — có đường import từ route
- [select.tsx](./components/ui/select.tsx) — chưa thấy đường import từ route
- [sonner.tsx](./components/ui/sonner.tsx) — chưa thấy đường import từ route
- [tabs.tsx](./components/ui/tabs.tsx) — có đường import từ route
- [textarea.tsx](./components/ui/textarea.tsx) — chưa thấy đường import từ route
