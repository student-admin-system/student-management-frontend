# طلّابي — UI/UX and Arabic Copy Design Reference

This is the shared design contract for tenant-facing staff screens and the public Parent Portal. Apply it to new work and refactors. Super Admin screens are intentionally out of scope for this edition. This document does not authorize changes to tenant, platform, or business rules.

## Product and visual direction

- Make routine school work feel calm, quick, and trustworthy. Prioritize student identity, current context (date, subject, level, month), next action, and status. Decorative gradients, oversized panels, repeated summaries, and explanatory prose must not compete with the task.
- Use a light neutral canvas (`gray-50`/`slate-50`), white surfaces, dark slate/gray text, and blue as the primary navigation/action color. The existing manifest uses `#1d4ed8`; keep primary actions in that blue family. Use green/emerald for success/paid/present, amber for due/warning/deferred, rose/red for absent/error/destructive, purple for waived, and gray for neutral/inactive. Color always accompanies a label/icon; never communicate state by color alone.
- Prefer thin neutral borders, restrained shadows, 12–16px radii, and one clear elevation level. Avoid placing cards inside cards unless the inner region is a genuinely separate workflow. Establish consistent tokens/utilities in implementation rather than inventing page-specific palettes.
- Cairo is the product typeface. Use a clear hierarchy: page title ~24–30px bold, section title ~16–20px bold, body 14–16px, metadata 12–13px. Avoid tiny text for important actions or financial figures. Use Western digits and tabular numerals for IDs, dates, scores, counts, and `ج.م` amounts.

## RTL, layout, and responsive ergonomics

- Preserve `<html lang="ar" dir="rtl">`; use logical CSS/layout behavior and verify icon/action order in RTL. Keep phone numbers, IDs, dates, month keys, URLs, and amounts legible as LTR/Western-digit tokens without reversing surrounding Arabic text.
- Mobile-first, no horizontal page overflow. Use `min-w-0`, `max-w-full`, wrapping names, and compact cards in place of wide data tables on narrow screens. Keep primary touch targets about 44px high; secondary actions may be smaller only if still comfortably tappable.
- On desktop, use available width for paired related filters (typically two per row; three only when controls remain readable). On tablet, use two columns where practical. On phones, stack controls in task order; do not force horizontal scrolling for filter bars.
- Keep page content at a readable max width where data density permits; tables/reports can use wider space. Group filters in a quiet surface or one compact toolbar, not a vertical wall of individually boxed fields. Keep active filter context visible and provide an obvious reset when useful.
- A screen should answer “what do I need to do now?” quickly. Show the essential summary first; put secondary history/details behind a tab, disclosure, or linked detail page. Preserve subject + level context for subject-specific actions.

## Only What You Need / de-cluttering rule

Every screen shows only what is essential for its task. Remove duplicate totals, repeated explanatory copy, low-value metadata, and unrelated history from the primary view. Do not solve clutter by hiding important safety information: keep consequences near destructive or financial confirmations. Use progressive disclosure for archived/voided data, long histories, and advanced filters. Empty states should explain the immediate next step in one short sentence and offer one relevant action.

## Component patterns

- **Cards:** use for a meaningful grouped task or KPI, not every field. Dashboard KPI cards should be scannable and link through the metric when that is the natural next action. Keep parent portal access as a compact utility link/action, not a promotional hero card.
- **Buttons:** one visually dominant primary action per region; secondary actions are outlined/quiet; destructive actions are red and separated. Use verb + object (e.g. “سجّل الحضور”, “احفظ التعديلات”). Show loading/disabled states and prevent duplicate submission. Confirmation dialogs state the consequence and use explicit confirm/cancel labels.
- **Inputs:** persistent visible labels; placeholders are examples/hints, never a replacement for labels. Keep related fields in a responsive grid. Inline validation belongs beside the field; general API errors use the shared alert/toast pattern and plain language.
- **Badges:** short, consistent state words (نشط، غير نشط، مدفوع، مستحق، معفى، ملغي، حاضر، غائب). Pair color with text and keep badge sizes consistent.
- **Tables/lists:** strongest identifiers first, numeric columns aligned consistently, actions in a predictable final column. On mobile, convert rows into labeled cards or prioritize a small useful set of columns. Keep pagination and totals close to the list; retain search/filter context when changing pages.
- **Modals:** use only for decisions that require focus (delete, waive, void, confirm billing). Keep forms inline for ordinary editing when feasible. Avoid nested dialogs and lengthy legalistic text.
- **Skeleton/loading:** match the eventual content shape; use a concise status. **Empty:** distinguish “no data exists” from “no matches” and from errors. **Errors:** state what failed and how to recover; never expose raw technical errors. **Toasts/alerts:** short, specific, non-duplicated, dismissible where appropriate; do not rely on color alone.

## Egyptian Arabic voice

Use natural, respectful, clear Egyptian Arabic. Address staff in direct, friendly verbs and parents in polite neutral language. Prefer common Egyptian phrasing (“اختار”، “دوّر”، “لسه”، “مفيش”) without slang that undermines trust. Avoid stiff/formal constructions (“يرجى”، “تم القيام بـ”، “لا يوجد”) where a simpler phrase works. Keep finance and safety wording exact, not casual or ambiguous. Use one term consistently: “طالب”، “ولي الأمر”، “المادة”، “المستوى”، “الحصة”، “الاشتراك”، “المبلغ المتبقي”. Keep codes/date formats/API terminology out of user-facing prose unless needed as a short hint.

## Audit-backed screen guidance

| Screen / files | Keep prominent | Reduce / change in later UI work |
| --- | --- | --- |
| Dashboard — `app/page.tsx` | Core role-aware KPIs and the most-used quick actions | Parent portal open/copy/share controls should become a compact utility row/link; current dedicated blue panel is too visually heavy relative to the dashboard task. Do not duplicate each KPI’s report action elsewhere. |
| Navigation — `components/Navbar.tsx`, `app/layout.tsx` | Clear current location, grouped operations/reports, role identity | Keep labels short and grouping predictable; on mobile avoid a tall, crowded menu and ensure the open/close action and active route are obvious. |
| Student directory — `app/students/page.tsx` | Search, student identity, enrollment/status, remaining balance, add student | Four independent filters (subject, level, enrollment status, financial status) should form a 2-column desktop/tablet filter grid, then stack on phone. Keep reset near filters; preserve page when filters/search change appropriately. |
| New student — `app/students/new/page.tsx` | Name, level, subjects, contact fields, save | Group related phone/guardian and school/note fields; visually distinguish required vs optional; keep duplicate/no-phone warnings focused and concise. |
| Student profile — `app/students/[id]/page.tsx` | Name/number/status and essential contact, followed by a prominent **إجمالي المديونيات** figure with a link to the detailed statement | Place the debt summary directly after identity/contact, then show enrolled subjects and monthly billing, attendance, exams, and charges. Do not show payment history on the profile overview; keep exams and charge history collapsed, show only unpaid charges by default, and keep void history collapsed. |
| Attendance — `app/attendance/page.tsx` | Date + subject + level context; attended/not-yet-recorded counts; search; immediate billing-aware record action | Put date, subject, and level in a compact responsive filter group (2+ columns when possible). Keep action choices clearly named and distinguish already-recorded/cancelled states. Make roster identity and action easy to scan; avoid tiny 10–11px action labels where possible. Keep confirmations for billing/cancellation and avoid repeated fee explanations. |
| Payments — `app/payments/page.tsx` | Student selection, due total, settle charge / record subscription, payment status | Two workflows are valid but visually dense; make tabs/actions clearly separate and show only the selected workflow’s relevant fields. Collapse older payment history; explain restrictions in a brief inline warning with a route to the place that can resolve them. |
| Exams — `app/exams/page.tsx` | Month/subject, create exam, roster score entry and absent state | Group month/subject filters; keep exam creation separate from score entry. Make empty score = absent explicit and keep save feedback close to roster. |
| Subjects — `app/subjects/page.tsx`; Fees — `app/fees/page.tsx` | Admin CRUD and current configuration | Use compact forms and clear active/inactive state; group related fields and avoid showing long configuration history ahead of the current editable settings. |
| Attendance reports — `app/reports/attendance/page.tsx` | Date/level and present/absent totals; student detail by subject | Pair filters where widths allow. Visually separate daily and cumulative/student report modes; preserve subject context. |
| Collections — `app/reports/collections/page.tsx` | Date, total collected, rows, export and pagination | Keep filter/export in one toolbar; provide compact mobile row cards and clear no-results copy. |
| Debtors — `app/reports/debtors/page.tsx` | Outstanding amount, student + subject/level, waive action | Pair subject/level filters; make waiver consequences explicit, and keep per-student debt breakdown accessible without overloading the table. |
| Financial — `app/reports/financial/page.tsx` | Month and charged/collected/waived/outstanding totals | Preserve actionable waived/outstanding metrics and unassigned legacy bucket. Reduce duplicate KPI/detail labels; use a compact month/export row and explain exceptional unassigned data in one concise note. |
| Waived — `app/reports/waived/page.tsx` | Month, subject/level context, waived rows and pagination | Group subject/level/month in a responsive filter grid. Use one concise empty state; keep exports secondary. |
| Student statement — `app/reports/statement/page.tsx` | Student identity, balance, charges and payments with true pagination | Recommendation: keep the statement strictly financial (charges, receipts/payments, waivers/voids, running balance); remove attendance rows from this view. See decision note below. |
| Parent portal — `app/parent/[slug]/page.tsx`, `app/parent/page.tsx` | School/business identity, explain lookup by registered phone + selected month, clear result identity and attendance/dues/exam sections | Keep public tenant-specific branding and scope clear; don't imply a staff login. Provide a calm trust cue about using the phone registered with the school, concise errors, and no sensitive data before a match. On mobile, one-column form/results, readable month, touch-sized submit, clear loading/no-match/result states. Replace overly formal copy and ensure no unnecessary financial detail competes with the current month. |
| Login — `app/login/page.tsx` | School system identity, phone/username and password, sign-in action | Keep only sign-in essentials; make error/recovery copy direct and avoid marketing text. |
| Settings — `app/settings/page.tsx` | Business/teacher settings, assistants, password update | Separate the three tasks in clear sections; keep destructive/deactivation actions distinct from routine edit/save. |
| Shared states — `components/Alert.tsx`, `components/ConfirmModal.tsx`, page-level lists/forms | Consistent concise feedback, explicit confirmation, shape-matched loading | Audit every state for a task-specific next step; avoid generic or repeated messages, tiny controls, and different terms for the same state. |

## Student statement decision and pagination plan

**Recommendation: remove attendance entries from “كشف حساب طالب”.** The financial statement’s purpose is to reconcile money: charges, collected payments/receipts, waivers/voids, and a balance. Attendance is an operational/academic record; interleaving lesson rows makes the ledger longer, obscures balance changes, and can confuse attendance count with billable charge. The counterpoint is that staff may need to explain per-lesson charges. Preserve a deep link to the student’s attendance report/profile and include the lesson date/reference on the corresponding financial charge. If educators explicitly require a combined printable record, offer it as a separate “ملخص شامل” export, not the default financial statement.

The frontend statement now displays financial entries only and links to the student's separate attendance report. The existing API still returns independent paginated charges, payments, and attendance; the frontend leaves that response contract unchanged and ignores the attendance payload. Its charge/payment pagination remains server-side and independently paged. If a unified chronological ledger with a true per-entry running balance is needed, coordinate a backend/API/database change first: merge financial events, define stable ordering and pagination, and calculate balances from the full ordered history rather than the currently visible page. Do not silently change pagination semantics in the frontend alone.

## Egyptian Arabic copy glossary (current → recommended)

Use the recommendation consistently when these exact/current variants appear. Preserve legal/financial meaning while simplifying surrounding language.

| Current / formal wording | Recommended Egyptian Arabic |
| --- | --- |
| يرجى إدخال / يرجى اختيار | اكتب / اختار |
| ابحث بالاسم، برقم الطالب (#12)، أو برقم الهاتف... | دوّر بالاسم أو رقم الطالب أو رقم الموبايل... |
| لا يوجد طلاب مطابقون | مفيش طلاب مطابقين للبحث |
| لا توجد مستويات مسجلة! يرجى إضافة مستوى ومواده أولاً من صفحة المواد. | مفيش مستويات متسجلة لسه. ضيف مستوى ومواده من صفحة المواد الأول. |
| لا توجد مواد مرتبطة بهذا المستوى. يرجى إضافة المواد للمستوى من صفحة المواد. | مفيش مواد للمستوى ده لسه. ضيف المواد من صفحة المواد الأول. |
| تسجيل طالب جديد | سجّل طالب جديد |
| حفظ وتسجيل الطالب | احفظ بيانات الطالب |
| إعادة ضبط | امسح البيانات |
| هاتف ولي الأمر / هاتف الطالب | موبايل ولي الأمر / موبايل الطالب |
| غير مسجل / غير مسجلة | مش متسجل / مش متسجلة |
| سجل الطلاب | الطلاب |
| حالة القيد | حالة الطالب |
| الموقف المالي | حالة السداد |
| محذوف من السجل النشط | مش ظاهر ضمن الطلاب النشطين |
| سجل المدفوعات المسددة | سجل الدفعات |
| لا توجد دفعات سابقة مسجلة | مفيش دفعات متسجلة قبل كده |
| لا توجد مدفوعات مؤكدة | مفيش دفعات مؤكدة لسه |
| تسجيل المدفوعات والتحصيل | تسجيل دفعة |
| إجمالي الرسوم المستحقة | إجمالي المبلغ المطلوب |
| تم سداد وتفعيل الاشتراك الشهري | اتسدد الاشتراك الشهري واتفعّل |
| لا يمكن تسجيل اشتراك لطالب محذوف من السجل النشط | مش ممكن تسجّل اشتراك لطالب مش ظاهر ضمن الطلاب النشطين |
| يرجى تحديد الشهر المراد سداد اشتراكه | اختار شهر الاشتراك اللي هيتسدد |
| كشف حساب طالب | كشف حساب الطالب |
| عرض مفصل لسجل حضور الطالب ورسومه ومدفوعاته والرصيد المستحق مع إمكانية الطباعة | تفاصيل الرسوم والدفعات والرصيد المستحق، مع إمكانية الطباعة |
| سجل الحضور | الحضور والغياب |
| لا يوجد حضور مسجل | مفيش حضور متسجل |
| استعلام ولي الأمر | متابعة الطالب لولي الأمر |
| أدخل رقم الهاتف المسجل لدى المدرسة للاطلاع على الحضور والاشتراكات والامتحانات. | اكتب رقم الموبايل المسجل في المدرسة عشان تتابع الحضور والاشتراكات والامتحانات. |
| أدخل رقم هاتف الطالب أو ولي الأمر | اكتب موبايل الطالب أو ولي الأمر |
| لا يوجد تسجيل لمادة أو مستوى في هذا الشهر. | الطالب مش متسجل في مادة أو مستوى الشهر ده. |
| لا توجد مستحقات متبقية. | مفيش مبالغ متبقية. |
| لا توجد امتحانات مسجلة في هذا الشهر. | مفيش امتحانات متسجلة الشهر ده. |
| الصفحة غير متاحة / تعذر العثور على... | الصفحة دي مش متاحة / مش قادرين نوصل للصفحة دي. |
| تأكيد / إلغاء | أكّد / إلغاء (keep “إلغاء” for the destructive action itself) |
| جاري التحميل... / جاري الحفظ... | بنحمّل البيانات... / بنحفظ البيانات... |
| تم الحفظ بنجاح | اتحفظت البيانات بنجاح |
| حدث خطأ، يرجى المحاولة مرة أخرى | حصلت مشكلة. جرّب تاني. |
| إجمالي المبالغ المفروضة | إجمالي المبالغ المطلوبة |
| إجمالي المدفوعات المسددة | إجمالي اللي اتدفع |
| المديونيات | إجمالي المديونيات (preferred concise financial label; keep detailed explanation/link nearby) |

Copy changes are recommendations; standardize existing variants during the relevant screen implementation rather than globally rewriting domain wording without context.

## Phased implementation order

1. **Foundation:** adopt this reference; inventory exact strings and establish shared button/input/badge/alert/empty/pagination patterns and copy glossary. Fix accessibility/focus/touch-target inconsistencies without changing workflows.
2. **High-frequency operations:** navigation + dashboard, student search/registration, attendance. Simplify dashboard Parent Portal access, pair filters responsively, and optimize roster scan/record states.
3. **Student profile:** reorganize into essential overview + focused sections; remove payment history from profile view; show final remaining-debt figure with a clear action to the financial statement/debt detail.
4. **Financial workflows and statement contract:** simplify payment flows and reports; agree backend/database pagination contract first; make statement financial-only and remove attendance entries after backend/API changes are coordinated.
5. **Remaining admin/reports/public portal:** apply the same filter/list/state patterns to subjects, fees, exams, reports, settings, and `/parent/[slug]`; prioritize trust and mobile clarity on public lookup.
6. **Consistency pass:** review all labels, buttons, placeholders, warnings, empty/loading/error states against the glossary and verify RTL, Western digits, mobile overflow, keyboard/focus, and subject/level context across routes.
