import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export type Lang = 'en' | 'ar'

const STORE_KEY = 'cf_lang'
let current: Lang = 'en'

/**
 * Translation layer.
 *
 * English source strings are the keys. `t('Some text')` returns the Arabic
 * string when the interface is in Arabic and the original text otherwise, so a
 * missing entry degrades to English instead of breaking the page.
 * `{name}` placeholders are filled from the second argument.
 */
const AR: Record<string, string> = {
  // ---- shell / navigation ----
  Dashboard: 'لوحة التحكم',
  Clients: 'العملاء',
  Projects: 'المشاريع',
  Analytics: 'التحليلات',
  Account: 'الحساب',
  Notifications: 'الإشعارات',
  'Billing & plan': 'الفواتير والخطة',
  Settings: 'الإعدادات',
  'Admin panel': 'لوحة الإدارة',
  'Signed out': 'تم تسجيل الخروج',
  'Close menu': 'إغلاق القائمة',
  'Open menu': 'فتح القائمة',
  'Sign out': 'تسجيل الخروج',
  'New project': 'مشروع جديد',
  'local demo mode': 'وضع العرض المحلي',
  Workspace: 'مساحة العمل',
  plan: 'خطة',
  'Switch language': 'تغيير اللغة',

  // ---- shared UI ----
  Copy: 'نسخ',
  Copied: 'تم النسخ',
  'Copied to clipboard': 'تم النسخ إلى الحافظة',
  'Copy failed. Select the text and copy it manually.': 'فشل النسخ. حدّد النص وانسخه يدويًا.',
  Cancel: 'إلغاء',
  Confirm: 'تأكيد',
  'Close dialog': 'إغلاق النافذة',
  'just now': 'الآن',
  '{n}m ago': 'قبل {n} د',
  '{n}h ago': 'قبل {n} س',
  '{n}d ago': 'قبل {n} يوم',

  // ---- statuses & plans ----
  Draft: 'مسودة',
  Active: 'نشط',
  'In review': 'قيد المراجعة',
  Approved: 'معتمد',
  Completed: 'مكتمل',
  Archived: 'مؤرشف',
  Free: 'مجاني',
  free: 'مجاني',
  starter: 'البداية',
  pro: 'المحترف',
  agency: 'الوكالة',
  Starter: 'البداية',
  Pro: 'المحترف',
  Agency: 'الوكالة',
  '3 clients': '٣ عملاء',
  '3 active projects': '٣ مشاريع نشطة',
  'Client portal with your name': 'بوابة عميل باسمك',
  'File versions & feedback': 'نسخ الملفات والملاحظات',
  'Approvals with audit trail': 'موافقات بسجل كامل',
  '15 clients': '١٥ عميلًا',
  '20 active projects': '٢٠ مشروعًا نشطًا',
  '5 GB file storage': '٥ جيجابايت تخزين',
  'Custom portal branding': 'تخصيص هوية البوابة',
  'Email notifications': 'إشعارات بالبريد',
  '60 clients': '٦٠ عميلًا',
  '100 active projects': '١٠٠ مشروع نشط',
  '25 GB file storage': '٢٥ جيجابايت تخزين',
  'Full brand colours & logo': 'ألوان وشعار كامل',
  'Priority support': 'دعم بأولوية',
  'Unlimited clients & projects': 'عملاء ومشاريع بلا حدود',
  '100 GB file storage': '١٠٠ جيجابايت تخزين',
  'Team seats': 'مقاعد للفريق',
  'Admin & usage analytics': 'إدارة وتحليلات استخدام',
  'Onboarding call': 'مكالمة تعريفية',

  // ---- auth ----
  'One link. One project. One recorded approval.': 'رابط واحد. مشروع واحد. موافقة مسجّلة.',
  'Stop hunting through WhatsApp for the version the client approved.': 'بلا بحث في واتساب عن النسخة التي اعتمدها العميل.',
  'Private portal link per client': 'رابط بوابة خاص لكل عميل',
  'File versions kept side by side': 'نسخ الملفات محفوظة جنبًا إلى جنب',
  'Timestamped feedback on video': 'ملاحظات مربوطة بتوقيت في الفيديو',
  'Approval stored with name and time': 'الموافقة مسجّلة بالاسم والوقت',
  'Workspace isolation on every record.': 'عزل مساحة العمل على كل سجل.',
  'Back to site': 'رجوع إلى الموقع',
  'Welcome back': 'أهلًا بعودتك',
  'Sign in to your workspace.': 'سجّل الدخول إلى مساحة عملك.',
  Email: 'البريد الإلكتروني',
  Password: 'كلمة المرور',
  'Sign in': 'تسجيل الدخول',
  'Signed in': 'تم تسجيل الدخول',
  'No account yet?': 'لا تملك حسابًا؟',
  'Create a workspace': 'أنشئ مساحة عمل',
  'Forgot your password?': 'نسيت كلمة المرور؟',
  'Create your workspace': 'أنشئ مساحة عملك',
  'Free plan. No card. Your clients never need an account.': 'خطة مجانية. بلا بطاقة. عملاؤك لا يحتاجون حسابًا.',
  'Your name': 'اسمك',
  'At least 8 characters.': '٨ أحرف على الأقل.',
  'Create workspace': 'إنشاء مساحة العمل',
  'Workspace created': 'تم إنشاء مساحة العمل',
  'Already have an account?': 'لديك حساب بالفعل؟',
  'Reset your password': 'إعادة تعيين كلمة المرور',
  'This build has no email delivery configured, so the reset happens right here: enter the account email and the new password.':
    'لا يوجد بريد مُهيّأ في هذه النسخة، لذا تتم إعادة التعيين هنا: أدخل بريد الحساب وكلمة المرور الجديدة.',
  'Account email': 'بريد الحساب',
  'New password': 'كلمة المرور الجديدة',
  'Set new password': 'تعيين كلمة المرور',
  'Password updated. Sign in with the new one.': 'تم تحديث كلمة المرور. سجّل الدخول بالجديدة.',
  'Back to sign in': 'رجوع لتسجيل الدخول',

  // ---- marketing ----
  Features: 'المزايا',
  Pricing: 'الأسعار',
  FAQ: 'الأسئلة',
  'How it works': 'كيف يعمل',
  'Start free': 'ابدأ مجانًا',
  'Client collaboration, delivery, feedback and approvals for creative freelancers and small agencies.':
    'تعاون مع العملاء، تسليم، ملاحظات وموافقات للمستقلين والوكالات الصغيرة.',
  Terms: 'الشروط',
  Privacy: 'الخصوصية',
  '© {year} ClientFlow. Built as a production-oriented MVP.': '© {year} ClientFlow. نسخة أولية جاهزة للإنتاج.',
  'Client management': 'إدارة العملاء',
  'Every client, their contact details, history and archived work in one list with search and filters.':
    'كل عميل وبيانات التواصل وسجل الأعمال في قائمة واحدة مع بحث وفلاتر.',
  'Project delivery': 'تسليم المشاريع',
  'Draft, Active, In review, Approved, Completed. Start and due dates, timeline, and who can see what.':
    'مسودة، نشط، قيد المراجعة، معتمد، مكتمل. تواريخ البدء والتسليم، والجدول الزمني، ومن يرى ماذا.',
  'Secure client portal': 'بوابة عميل آمنة',
  'A unique invitation link per client. They see only their own project — no account to create, no data crossover.':
    'رابط دعوة خاص لكل عميل. يرى مشروعه فقط — بلا حساب ولا تداخل بيانات.',
  'File versions': 'نسخ الملفات',
  'Upload, organise and re-upload. Every version is kept so nobody argues about which cut they approved.':
    'ارفع ورتّب وأعد الرفع. كل نسخة محفوظة حتى لا يحدث خلاف عن النسخة المعتمدة.',
  'Structured feedback': 'ملاحظات منظّمة',
  'Comments with video timestamps, revision requests, and a resolved flag so nothing gets lost in WhatsApp.':
    'تعليقات بتوقيت الفيديو وطلبات تعديل وعلامة «تم»، حتى لا يضيع شيء في واتساب.',
  'Approvals with a record': 'موافقات بسجل',
  'Clients approve a specific version. ClientFlow records who approved it and when. Locked after approval.':
    'العميل يعتمد نسخة محددة، ويُسجّل النظام من اعتمدها ومتى. تُقفل بعد الاعتماد.',
  'New feedback, approvals, status changes and deadline reminders land in your inbox inside the app.':
    'الملاحظات الجديدة والموافقات وتغييرات الحالة وتذكيرات المواعيد تصل إلى صندوقك داخل التطبيق.',
  'Dashboard & analytics': 'لوحة التحكم والتحليلات',
  'Active projects, pending approvals, overdue work, portal visits and free-to-paid conversion in one view.':
    'المشاريع النشطة، الموافقات المعلّقة، المتأخرات، زيارات البوابة، والتحويل من مجاني إلى مدفوع في مكان واحد.',
  'Built to be safe': 'مبني ليكون آمنًا',
  'Row level security on every record, server-side validation, rate limits and audit logs.':
    'عزل على مستوى الصف في كل سجل، تحقق على الخادم، حدود للمعدل، وسجلات تدقيق.',
  'For video editors, designers and social managers': 'لمحرري الفيديو والمصممين ومديري السوشيال',
  'Deliver the work. Collect the feedback. Get the approval.': 'سلّم الشغل. اجمع الملاحظات. خُد الموافقة.',
  'ClientFlow gives every client one clean portal link for their project — files, versions, timestamped comments and a final approval that is recorded, so the "which version did you approve?" message never happens again.':
    'ClientFlow يعطي كل عميل رابط بوابة واحدًا لمشروعه — الملفات والنسخ والتعليقات المربوطة بالتوقيت وموافقة نهائية مسجّلة، فلن تتكرر رسالة «أنهي نسخة اعتمدتها؟».',
  'Start free — no card': 'ابدأ مجانًا — من غير كارت',
  'Free plan: 3 clients, 3 active projects, unlimited feedback. Paid plans from $9/month.':
    'الخطة المجانية: ٣ عملاء و٣ مشاريع نشطة وملاحظات بلا حدود. الخطط المدفوعة من ٩ دولار شهريًا.',
  'Northwind launch film': 'فيلم إطلاق Northwind',
  Progress: 'التقدّم',
  '2 comments': 'تعليقان',
  'approved cut': 'نسخة معتمدة',
  'Three steps from brief to sign-off': 'ثلاث خطوات من الفكرة إلى الاعتماد',
  'No client training, no shared drives, no screenshots of timelines.':
    'بلا تدريب للعميل، بلا مجلدات مشتركة، بلا سكرين شوت للجدول.',
  'Create the project': 'أنشئ المشروع',
  'Pick a client, add the brief, set the due date. The project appears on your dashboard with its status.':
    'اختر العميل، أضف الملخص، حدّد موعد التسليم. يظهر المشروع على لوحتك بحالته.',
  'Send the portal link': 'أرسل رابط البوابة',
  'One unique link per client. They open it, see only their project, and can comment on the exact second of the video.':
    'رابط واحد لكل عميل. يفتحه، يرى مشروعه فقط، ويعلّق على الثانية المحددة في الفيديو.',
  'Get the approval': 'خُد الموافقة',
  'They approve a specific version. ClientFlow stores who approved it and when, and moves the project to Approved.':
    'يعتمدون نسخة محددة، ويحفظ ClientFlow من اعتمدها ومتى، وينتقل المشروع إلى «معتمد».',
  'Everything a delivery workflow needs': 'كل ما يحتاجه سير التسليم',
  'Built as a real application with a database, not a landing page with pretty buttons.':
    'تطبيق حقيقي بقاعدة بيانات، لا صفحة تعريفية بأزرار جميلة.',
  'See all features': 'كل المزايا',
  'Pricing that starts at zero': 'أسعار تبدأ من صفر',
  'Start on Free, upgrade when the client list grows. Prices are placeholders for testing, not market-validated.':
    'ابدأ مجانًا وارتقِ عندما يكبر عدد العملاء. الأسعار تجريبية وليست مُسعّرة سوقيًا.',
  'Most popular': 'الأكثر اختيارًا',
  '/month': '/شهر',
  'Start with {plan}': 'ابدأ بـ {plan}',
  'Questions people ask before signing up': 'أسئلة تُطرح قبل التسجيل',
  'Do my clients need an account?': 'هل يحتاج عملائي إلى حساب؟',
  'No. Each client gets a private link. They open it and see only their own project — files, feedback and the approve button.':
    'لا. كل عميل يحصل على رابط خاص يفتحه ويرى مشروعه فقط — الملفات والملاحظات وزر الاعتماد.',
  'Can I still use WeTransfer or Drive?': 'هل أستطيع الاستمرار في WeTransfer أو Drive؟',
  'You can, but you lose the version history and the approval record. ClientFlow keeps both attached to the project.':
    'تستطيع، لكنك تخسر سجل النسخ وسجل الموافقة. ClientFlow يحفظ الاثنين مع المشروع.',
  'What happens when a project is approved?': 'ماذا يحدث عند اعتماد المشروع؟',
  'The approval is stored against that exact file version with the client name and the time. The project status moves to Approved.':
    'تُحفظ الموافقة على تلك النسخة بالاسم والوقت، وتنتقل حالة المشروع إلى «معتمد».',
  'Is my data isolated from other workspaces?': 'هل بياناتي معزولة عن مساحات العمل الأخرى؟',
  'Yes. Every record carries a workspace and row level security policies restrict access to it.':
    'نعم. كل سجل مرتبط بمساحة عمل، وسياسات العزل تمنع الوصول إلى غيرها.',
  'All questions': 'كل الأسئلة',
  'Your next client deserves a link, not a folder': 'عميلك القادم يستحق رابطًا، لا مجلدًا',
  'Create the workspace in under a minute. Free plan, no card.': 'أنشئ مساحة العمل في أقل من دقيقة. مجانية وبلا بطاقة.',
  'Create my workspace': 'أنشئ مساحة عملي',
  'Everything that ships in the application today, and what is still waiting on external configuration.':
    'كل ما هو متاح اليوم في التطبيق، وما ينتظر إعدادًا خارجيًا.',
  'What is not live yet': 'ما لم يُفعّل بعد',
  'Paid subscriptions': 'الاشتراكات المدفوعة',
  '— the billing architecture, plans, limits and usage tracking are built. No payment provider is connected, so nothing is ever charged and no plan upgrades itself.':
    '— بنية الفوترة والخطط والحدود وتتبع الاستخدام جاهزة. لا يوجد مزوّد دفع مربوط، فلا يُخصم أي مبلغ ولا ترتقي الخطة تلقائيًا.',
  '— in-app notifications work. Outbound email is prepared but not sending until an SMTP provider is configured.':
    '— إشعارات التطبيق تعمل. البريد الصادر جاهز لكنه لا يُرسل حتى يُربط مزوّد SMTP.',
  'Arabic RTL': 'العربية (RTL)',
  '— the layout is prepared for right-to-left, but the translation layer is not written yet. English first.':
    '— الواجهة العربية بالكامل مع اتجاه من اليمين إلى اليسار، ويمكن التبديل بين اللغتين من أي صفحة.',
  'Plans, limits and usage tracking are real inside the app. Checkout stays disabled until a payment provider is connected.':
    'الخطط والحدود وتتبع الاستخدام حقيقية داخل التطبيق. الدفع معطّل حتى يُربط مزوّد دفع.',
  'No card required and no charge possible yet.': 'لا حاجة لبطاقة ولا يمكن الخصم بعد.',
  'Plan changes inside the app are recorded as “pending payment” until Stripe, Paddle or Polar is connected and webhooks are verified. The prices above are proposals for testing.':
    'تغيير الخطة داخل التطبيق يُسجّل كـ«بانتظار الدفع» حتى يُربط مزوّد دفع وتُتحقق الويبهوكس. الأسعار أعلاه مقترحات للاختبار.',
  'What stops one client seeing another client’s work?': 'ما الذي يمنع عميلًا من رؤية عمل عميل آخر؟',
  'Every project belongs to one workspace and one client, and the portal only resolves the project tied to that invitation token. In the database, row level security policies enforce the same rule.':
    'كل مشروع تابع لمساحة عمل وعميل واحد، والبوابة لا تفتح إلا المشروع المرتبط برمز الدعوة. وفي قاعدة البيانات تُطبّق سياسات العزل القاعدة نفسها.',
  'Can clients approve a version and then change their mind?': 'هل يمكن للعميل اعتماد نسخة ثم يغيّر رأيه؟',
  'An approval is recorded against a specific file version with the name and time. If they want changes afterwards, a new version is uploaded and approved separately, so the history stays honest.':
    'الموافقة تُسجّل على نسخة محددة بالاسم والوقت. وإذا أراد تعديلات بعدها، تُرفع نسخة جديدة وتُعتمد منفصلة، فيبقى السجل صادقًا.',
  'How are revisions tracked?': 'كيف تُتابع التعديلات؟',
  'Feedback is a thread on the project, optionally pinned to a timestamp in the video. Marking it resolved keeps the open list short.':
    'الملاحظات خيط داخل المشروع، ويمكن ربطها بتوقيت في الفيديو. ووضع علامة «تم» يبقي القائمة المفتوحة قصيرة.',
  'What file types and sizes are supported?': 'ما أنواع وأحجام الملفات المدعومة؟',
  'Video, image, PDF, audio and zip. Uploads are validated by type and size; the demo caps a single file at 50 MB and the workspace at its plan storage limit.':
    'فيديو وصور وPDF وصوت وzip. يتم التحقق من النوع والحجم؛ والحد الأقصى للملف ٥٠ ميجابايت ولكل مساحة عمل حد خطتها.',
  'Is there a free plan?': 'هل توجد خطة مجانية؟',
  'Yes — 3 clients and 3 active projects with the full feedback and approval workflow.':
    'نعم — ٣ عملاء و٣ مشاريع نشطة مع دورة الملاحظات والموافقات كاملة.',
  'How does billing work?': 'كيف تعمل الفوترة؟',
  'Plans, limits and usage tracking are built, but no payment provider is connected yet. Nothing is charged, and upgrades show as pending payment.':
    'الخطط والحدود وتتبع الاستخدام جاهزة، لكن لا يوجد مزوّد دفع بعد. لا يُخصم شيء، والترقية تظهر كـ«بانتظار الدفع».',
  'What about Arabic?': 'وماذا عن العربية؟',
  'The interface is fully translated into Arabic with right-to-left layout. Switch languages from the header of any page.':
    'الواجهة مترجمة بالكامل إلى العربية باتجاه من اليمين إلى اليسار. بدّل اللغة من أعلى أي صفحة.',
  'Placeholder — requires legal review': 'نموذج مبدئي — يحتاج مراجعة قانونية',
  'Terms of Service': 'شروط الخدمة',
  'Privacy Policy': 'سياسة الخصوصية',
  'Draft for the MVP. Not legal advice and not reviewed by a lawyer. Replace before taking paying customers.':
    'مسودة للنسخة الأولى. ليست استشارة قانونية ولم يراجعها محامٍ. استبدلها قبل استقبال عملاء مدفوعين.',
  '1. The service': '١. الخدمة',
  'ClientFlow provides a client portal for project delivery, feedback and approvals. You are responsible for the content you upload and for having the rights to share it.':
    'يوفّر ClientFlow بوابة عملاء لتسليم المشاريع والملاحظات والموافقات. وأنت مسؤول عن المحتوى الذي ترفعه وعن امتلاكك حقوق مشاركته.',
  '2. Accounts': '٢. الحسابات',
  'You must provide accurate details and keep your password safe. You are responsible for activity under your account.':
    'يجب تقديم بيانات صحيحة والحفاظ على سرية كلمة المرور، وأنت مسؤول عن النشاط الجاري على حسابك.',
  '3. Plans and payment': '٣. الخطط والدفع',
  'Plan limits are enforced in the application. Payment is by manual wallet transfer: a plan changes only after an admin confirms your transfer. No card is charged automatically. See the refund and cancellation policy.':
    'حدود الخطط مطبقة داخل التطبيق. الدفع بتحويل يدوي على المحفظة: الخطة بتتغير بس بعد ما الإدارة تأكد التحويل بتاعك، ومفيش أي خصم أوتوماتيك من كارت. راجع سياسة الاسترجاع والإلغاء.',
  '4. Acceptable use': '٤. الاستخدام المقبول',
  'No unlawful content, no attempts to access another workspace, no automated abuse of the service.':
    'لا محتوى مخالف للقانون، ولا محاولات للوصول إلى مساحة عمل أخرى، ولا إساءة آلية للخدمة.',
  '5. Termination': '٥. الإنهاء',
  'You may delete your projects at any time. We may suspend accounts that abuse the service.':
    'يمكنك حذف مشاريعك في أي وقت، ويمكننا إيقاف الحسابات التي تسيء استخدام الخدمة.',
  'What we store': 'ما نخزّنه',
  'Account details (name, email), workspace and client records, project files you upload, feedback and approvals.':
    'بيانات الحساب (الاسم والبريد)، سجلات مساحة العمل والعملاء، ملفات المشاريع التي ترفعها، الملاحظات والموافقات.',
  'Where it lives': 'أين تُحفظ',
  'Data lives in a Supabase Postgres database with row level security, and files in object storage.':
    'البيانات في قاعدة Supabase Postgres بسياسات عزل على مستوى الصف، والملفات في تخزين كائنات.',
  'Who can see it': 'من يراها',
  'You, and the client you invite through a portal link — limited to their own project.':
    'أنت، والعميل الذي تدعوه عبر رابط البوابة — بمحدودية مشروعه فقط.',
  Deletion: 'الحذف',
  'Deleting a project removes its files, feedback and approvals. Deleting your account removes your workspace.':
    'حذف المشروع يحذف ملفاته وملاحظاته وموافقاته، وحذف حسابك يحذف مساحة عملك.',
  'Third parties': 'أطراف ثالثة',
  'Supabase for database, auth and storage; the hosting provider for the site. No advertising trackers are included.':
    'Supabase لقاعدة البيانات والمصادقة والتخزين، ومزوّد الاستضافة للموقع. لا توجد أدوات تتبع إعلانية.',

  // ---- portal ----
  'This link is not valid': 'هذا الرابط غير صالح',
  'It may have been revoked, or the project was deleted. Ask the studio for a fresh link.':
    'ربما أُلغي أو حُذف المشروع. اطلب رابطًا جديدًا من الاستوديو.',
  'Client portal · private link': 'بوابة العميل · رابط خاص',
  'Due {date}': 'التسليم {date}',
  '{files} files · {versions} versions': '{files} ملفات · {versions} نسخ',
  'Approved v{n}': 'معتمد v{n}',
  Files: 'الملفات',
  'No files yet': 'لا توجد ملفات بعد',
  'The studio has not uploaded anything for this project yet.': 'لم يرفع الاستوديو شيئًا لهذا المشروع بعد.',
  'latest v{n} · {size}': 'الأحدث v{n} · {size}',
  Download: 'تنزيل',
  'Could not fetch this file.': 'تعذّر جلب هذا الملف.',
  'earlier version': 'نسخة سابقة',
  'Your feedback': 'ملاحظاتك',
  'Write a comment for the studio…': 'اكتب تعليقًا للاستوديو…',
  'Your comment is visible to the studio.': 'تعليقك مرئي للاستوديو.',
  'Send feedback': 'إرسال الملاحظة',
  'No comments yet': 'لا توجد تعليقات بعد',
  Client: 'عميل',
  Studio: 'الاستوديو',
  Resolved: 'تم',
  'Approve the work': 'اعتماد العمل',
  'Approved.': 'تم الاعتماد.',
  '{name} approved {file} v{v} on {date}.': '{name} اعتمد {file} v{v} في {date}.',
  'This approval is locked to that version. If the studio uploads a new version, a new approval is needed.':
    'هذه الموافقة مقفولة على تلك النسخة. وإذا رفع الاستوديو نسخة جديدة، يلزم اعتماد جديد.',
  'You are approving': 'أنت تعتمد',
  'Who is approving?': 'من يعتمد؟',
  'Note (optional)': 'ملاحظة (اختياري)',
  'Anything to add?': 'أي شيء تريد إضافته؟',
  'Approve v{n}': 'اعتماد v{n}',
  'Approving records your name and the time against this exact version.': 'الاعتماد يسجّل اسمك والوقت على هذه النسخة تحديدًا.',
  'Nothing to approve until the studio uploads a file.': 'لا شيء للاعتماد حتى يرفع الاستوديو ملفًا.',
  'This portal': 'هذه البوابة',
  Project: 'المشروع',
  Status: 'الحالة',
  'You are seeing this project only. Nothing else in the studio\'s workspace is reachable from this link.':
    'أنت ترى هذا المشروع فقط. لا يمكن الوصول إلى أي شيء آخر في مساحة عمل الاستوديو من هذا الرابط.',
  'Powered by ClientFlow': 'مدعوم بـ ClientFlow',
  'Write a comment first.': 'اكتب تعليقًا أولًا.',
  'Comment sent': 'تم إرسال التعليق',
  'Add your name so the approval is recorded properly.': 'أضف اسمك ليُسجّل الاعتماد بشكل صحيح.',
  'Approved — thank you': 'تم الاعتماد — شكرًا لك',
  'Pin a comment to the video': 'اربط تعليقك بتوقيت في الفيديو',
  'Load the video': 'تحميل الفيديو',
  'Pause where the change is needed, then pin it.': 'أوقف الفيديو عند اللحظة المطلوبة ثم ثبّتها.',
  'Pin at {time}': 'تثبيت عند {time}',
  'Comment will be pinned at': 'سيُثبّت التعليق عند',

  // ---- dashboard / clients / projects ----
  'Welcome back, {name}': 'أهلًا بعودتك، {name}',
  'Where your delivery work stands today.': 'أين وصل شغل التسليم اليوم.',
  'Add client': 'إضافة عميل',
  'Free plan in use: {clients}/3 clients and {projects}/3 active projects.': 'الخطة المجانية: {clients}/٣ عملاء و{projects}/٣ مشاريع نشطة.',
  'Compare plans': 'مقارنة الخطط',
  'Active projects': 'مشاريع نشطة',
  '{n} waiting on review': '{n} بانتظار المراجعة',
  'in this workspace': 'في مساحة العمل',
  'Pending approvals': 'موافقات معلّقة',
  'projects in review': 'مشاريع قيد المراجعة',
  Overdue: 'متأخر',
  'past the due date': 'تجاوز موعد التسليم',
  'nothing overdue': 'لا متأخرات',
  'No projects yet': 'لا توجد مشاريع بعد',
  'Create a client, then a project, then send the portal link. Everything else follows.':
    'أنشئ عميلًا ثم مشروعًا ثم أرسل رابط البوابة. والباقي يأتي تباعًا.',
  'Load sample data': 'تحميل بيانات تجريبية',
  'Add your first client': 'أضف أول عميل',
  'Create a project': 'إنشاء مشروع',
  'Upcoming deadlines': 'مواعيد التسليم القادمة',
  'All projects': 'كل المشاريع',
  'Nothing scheduled': 'لا مواعيد قادمة',
  'Projects without a due date do not appear here.': 'المشاريع بلا موعد تسليم لا تظهر هنا.',
  'due {date}': 'التسليم {date}',
  'Recent activity': 'النشاط الأخير',
  'Nothing logged yet': 'لا يوجد سجل بعد',
  'Client changes, uploads and approvals appear here.': 'تغييرات العملاء والرفع والموافقات تظهر هنا.',
  'Portal visits': 'زيارات البوابة',
  'times a client opened a portal link.': 'مرة فتح فيها عميل رابط البوابة.',
  Storage: 'التخزين',
  '{n} MB used': '{n} ميجابايت مستخدمة',
  '{plan} plan · {clients} clients · {projects} projects': 'خطة {plan} · {clients} عميلًا · {projects} مشروعًا',
  '{n} active clients in this workspace.': '{n} عميلًا نشطًا في مساحة العمل.',
  'New client': 'عميل جديد',
  'Search clients': 'ابحث في العملاء',
  'No matching clients': 'لا عملاء مطابقون',
  'No clients yet': 'لا يوجد عملاء بعد',
  'Try a different search.': 'جرّب بحثًا آخر.',
  'Add the people you deliver work to.': 'أضف من تسلّم لهم العمل.',
  Company: 'الشركة',
  Contact: 'التواصل',
  Added: 'أُضيف',
  Edit: 'تعديل',
  Restore: 'استعادة',
  Archive: 'أرشفة',
  Delete: 'حذف',
  'Client restored': 'تم استعادة العميل',
  'Client archived': 'تم أرشفة العميل',
  'Delete client?': 'حذف العميل؟',
  'This removes {name} and {n} project(s) with their files, feedback and approvals. This cannot be undone.':
    'سيحذف هذا {name} و{n} مشروع مع ملفاته وملاحظاته وموافقاته. لا يمكن التراجع.',
  'Client deleted': 'تم حذف العميل',
  'Edit client': 'تعديل عميل',
  'Save changes': 'حفظ التغييرات',
  'Create client': 'إنشاء عميل',
  'Client name': 'اسم العميل',
  Phone: 'الهاتف',
  Notes: 'ملاحظات',
  'Internal only — never shown in the portal.': 'داخلية فقط — لا تظهر في البوابة أبدًا.',
  'Client created': 'تم إنشاء العميل',
  'Client updated': 'تم تحديث العميل',
  '{n} projects, {m} waiting on client review.': '{n} مشروعًا، و{m} بانتظار مراجعة العميل.',
  'Add a client first — a project has to belong to someone.': 'أضف عميلًا أولًا — المشروع يجب أن ينتمي لشخص.',
  'Go to clients': 'اذهب إلى العملاء',
  All: 'الكل',
  'No projects here': 'لا مشاريع هنا',
  'Create a project to start delivering work.': 'أنشئ مشروعًا لبدء التسليم.',
  Due: 'التسليم',
  Feedback: 'الملاحظات',
  open: 'مفتوحة',
  'Delete project?': 'حذف المشروع؟',
  'This removes “{title}” with its files, feedback and approvals.': 'سيحذف «{title}» مع ملفاته وملاحظاته وموافقاته.',
  'Project deleted': 'تم حذف المشروع',
  'Project updated': 'تم تحديث المشروع',
  'Project created': 'تم إنشاء المشروع',
  'Edit project': 'تعديل مشروع',
  'Create project': 'إنشاء مشروع',
  'Project title': 'عنوان المشروع',
  'Start date': 'تاريخ البدء',
  'Due date': 'تاريخ التسليم',
  Brief: 'الملخص',
  'What are we delivering?': 'ما الذي نسلّمه؟',
  'User registrations': 'تسجيلات المستخدمين',
  'Active users (logged activity)': 'مستخدمون نشطون (بنشاط مسجّل)',
  'Created projects': 'المشاريع المُنشأة',
  'Client portal visits': 'زيارات بوابة العملاء',
  'Approvals completed': 'الموافقات المكتملة',
  'Free-to-paid conversions': 'التحويل من مجاني إلى مدفوع',
  'MRR (USD)': 'الإيراد الشهري (دولار)',
  'Product metrics computed from this workspace\'s own records.': 'مؤشرات محسوبة من سجلات مساحة العمل هذه.',
  '{n} in flight': '{n} قيد التنفيذ',
  'recorded sign-offs': 'اعتمادات مسجّلة',
  'client opens': 'فتح من العملاء',
  'of {n} MB': 'من {n} ميجابايت',
  'Product analytics': 'تحليلات المنتج',
  'Live values, not simulated': 'قيم حقيقية لا محاكاة',
  'Usage log': 'سجل الاستخدام',
  'No usage recorded yet': 'لا يوجد استخدام مسجّل',
  Event: 'الحدث',
  Detail: 'التفصيل',
  When: 'الوقت',

  // ---- project detail ----
  'Project not found': 'المشروع غير موجود',
  'It may have been deleted.': 'ربما تم حذفه.',
  'Back to projects': 'رجوع إلى المشاريع',
  'Status updated': 'تم تحديث الحالة',
  Upload: 'رفع',
  Overview: 'نظرة عامة',
  'Files ({n})': 'الملفات ({n})',
  'Feedback ({n})': 'الملاحظات ({n})',
  'Approvals ({n})': 'الموافقات ({n})',
  'Client portal': 'بوابة العميل',
  'No brief written yet.': 'لم يُكتب ملخص بعد.',
  Activity: 'النشاط',
  'No activity recorded yet.': 'لا نشاط مسجّل بعد.',
  Details: 'التفاصيل',
  Start: 'البدء',
  Versions: 'النسخ',
  'Not yet': 'ليس بعد',
  'Portal access': 'الوصول إلى البوابة',
  'One private link for {name}. They see only this project.': 'رابط خاص لـ{name}. يرى هذا المشروع فقط.',
  'Open as the client': 'افتح كالعميل',
  'Files & versions': 'الملفات والنسخ',
  'Upload version': 'رفع نسخة',
  'Upload the first cut. Every later upload becomes a new version, so the client\'s approval always points at an exact file.':
    'ارفع أول نسخة. كل رفع لاحق يصبح نسخة جديدة، فتشير موافقة العميل دائمًا إلى ملف محدد.',
  'Upload a file': 'رفع ملف',
  '{n} versions · latest v{v} · {size}': '{n} نسخ · الأحدث v{v} · {size}',
  'New version': 'نسخة جديدة',
  'No note': 'بلا ملاحظة',
  'This version has no stored file in this browser.': 'لا يوجد ملف محفوظ لهذه النسخة.',
  'Delete version': 'حذف النسخة',
  'Delete this version?': 'حذف هذه النسخة؟',
  'v{n} of {file} will be removed.': 'ستُحذف v{n} من {file}.',
  'Version deleted': 'تم حذف النسخة',
  'Approval record': 'سجل الموافقات',
  'Locked once given': 'مقفول بعد الاعتماد',
  'Nothing approved yet': 'لا اعتمادات بعد',
  'When the client approves a version in the portal, it is recorded here with their name and the exact time.':
    'عند اعتماد العميل لنسخة في البوابة، يُسجّل هنا باسمه والوقت بالضبط.',
  'v{n} approved': 'v{n} معتمدة',
  'Approved by {name} · {date}': 'اعتمدها {name} · {date}',
  'Client portal link': 'رابط بوابة العميل',
  '{n} visits': '{n} زيارة',
  'Send this to {name}. Anyone with the link can open this one project only. Revoking it stops the link immediately.':
    'أرسل هذا إلى {name}. أي شخص لديه الرابط يفتح هذا المشروع فقط. وإلغاؤه يوقف الرابط فورًا.',
  'Copy link': 'نسخ الرابط',
  'Preview the portal': 'معاينة البوابة',
  'Revoke link': 'إلغاء الرابط',
  'Revoke this link?': 'إلغاء هذا الرابط؟',
  'The current link stops working. A new one can be created afterwards.': 'سيتوقف الرابط الحالي، ويمكن إنشاء رابط جديد بعدها.',
  'Link revoked': 'تم إلغاء الرابط',
  'Last opened: {date}. Created {date2}.': 'آخر فتح: {date}. أُنشئ في {date2}.',
  'Upload to': 'الرفع إلى',
  'New file': 'ملف جديد',
  '{name} (new version)': '{name} (نسخة جديدة)',
  'File name': 'اسم الملف',
  'Defaults to the uploaded file name.': 'الافتراضي اسم الملف المرفوع.',
  'Click to choose a file': 'اضغط لاختيار ملف',
  'Video, image, PDF, audio or zip — up to 50 MB': 'فيديو، صورة، PDF، صوت أو zip — حتى ٥٠ ميجابايت',
  'Version note': 'ملاحظة النسخة',
  'What changed in this cut?': 'ما الذي تغيّر في هذه النسخة؟',
  'Choose a file first.': 'اختر ملفًا أولًا.',
  Uploaded: 'تم الرفع',
  'Uploading…': 'جارٍ الرفع…',
  'Feedback thread': 'خيط الملاحظات',
  Open: 'مفتوحة',
  'Comment added': 'تمت إضافة التعليق',
  'Write a comment… use the video below to pin it to a moment.': 'اكتب تعليقًا… استخدم الفيديو أدناه لربطه بلحظة.',
  'Client comments appear here too.': 'تعليقات العميل تظهر هنا أيضًا.',
  'Add comment': 'إضافة تعليق',
  'No comments': 'لا تعليقات',
  'Everything is resolved.': 'كل شيء تم.',
  'Nothing has been written yet.': 'لم يُكتب شيء بعد.',
  Resolve: 'تم',
  Reopen: 'إعادة فتح',
  'Latest video': 'أحدث فيديو',
  'Load preview': 'تحميل المعاينة',
  'Load the latest version to pin comments to a timestamp.': 'حمّل أحدث نسخة لربط التعليقات بالتوقيت.',
  'Remove': 'إزالة',

  // ---- account pages ----
  '{n} unread.': '{n} غير مقروء.',
  'Mark all read': 'تعليم الكل كمقروء',
  'All marked read': 'تم تعليم الكل كمقروء',
  'Nothing here yet': 'لا شيء هنا بعد',
  'Feedback, approvals and status changes land here.': 'الملاحظات والموافقات وتغييرات الحالة تصل هنا.',
  'Mark read': 'تعليم كمقروء',
  'Email notifications are not sending yet: no SMTP provider is configured, so nothing here is duplicated by email.':
    'إشعارات البريد لا تُرسل بعد: لا يوجد مزوّد SMTP مُهيّأ، فلا يتكرر شيء عبر البريد.',
  'Your profile and workspace branding.': 'ملفك الشخصي وهوية مساحة العمل.',
  Profile: 'الملف الشخصي',
  'Full name': 'الاسم الكامل',
  'Save profile': 'حفظ الملف',
  'Profile saved': 'تم حفظ الملف',
  'Project saved': 'تم حفظ المشروع',
  'Workspace name': 'اسم مساحة العمل',
  'Portal brand name': 'اسم العلامة في البوابة',
  'Shown at the top of the client portal.': 'يظهر أعلى بوابة العميل.',
  'Brand colour': 'لون العلامة',
  'Used on the portal header.': 'يُستخدم في رأس البوابة.',
  'Save workspace': 'حفظ مساحة العمل',
  'Workspace saved': 'تم حفظ مساحة العمل',
  Security: 'الأمان',
  'Supabase Auth owns credentials and sessions in the hosted build. Passwords are never stored by the app itself.':
    'Supabase Auth يدير بيانات الدخول والجلسات في النسخة المستضافة، والتطبيق لا يخزّن كلمات المرور.',
  'Two-factor authentication is not implemented yet.': 'المصادقة الثنائية غير مطبقة بعد.',
  'You are on the {plan} plan.': 'أنت على خطة {plan}.',
  'Monthly cost': 'التكلفة الشهرية',
  'payment provider not connected': 'لا يوجد مزوّد دفع مربوط',
  'Checkout is disabled.': 'الدفع معطّل.',
  'Plans, limits and usage tracking are real, but no payment provider is connected, so nothing can be charged and no upgrade takes effect until webhooks are verified.':
    'الخطط والحدود وتتبع الاستخدام حقيقية، لكن لا يوجد مزوّد دفع، فلا يُخصم شيء ولا تسري ترقية حتى تُتحقق الويبهوكس.',
  'Current plan': 'الخطة الحالية',
  'Switch to {plan}': 'التبديل إلى {plan}',
  'Plan recorded as pending payment — no charge made': 'سُجّلت الخطة بانتظار الدفع — بلا أي خصم',
  'Admins only': 'للمشرفين فقط',
  'This panel is limited to the platform administrator.': 'هذه اللوحة مخصّصة لمشرف المنصة فقط.',
  'Platform-wide view: users, workspaces, plans and usage.': 'عرض على مستوى المنصة: المستخدمون ومساحات العمل والخطط والاستخدام.',
  Administrator: 'مشرف',
  Users: 'المستخدمون',
  Workspaces: 'مساحات العمل',
  MRR: 'الإيراد الشهري',
  'active subscriptions': 'اشتراكات نشطة',
  Approvals: 'الموافقات',
  'Suspend abusive accounts or move a plan': 'أوقف الحسابات المسيئة أو انقل الخطة',
  User: 'المستخدم',
  Plan: 'الخطة',
  Suspended: 'موقوف',
  Suspend: 'إيقاف',
  'Plan updated': 'تم تحديث الخطة',
  'Account restored': 'تمت استعادة الحساب',
  'Account suspended': 'تم إيقاف الحساب',
  'Private client files are not listed here on purpose. Admin sees counts and account state only.':
    'ملفات العملاء الخاصة لا تُعرض هنا بقصد. المشرف يرى الأعداد وحالة الحسابات فقط.',
  'This panel reads accounts server-side; the service key never reaches the browser.':
    'هذه اللوحة تقرأ الحسابات على الخادم، ومفتاح الخدمة لا يصل إلى المتصفح أبدًا.',

  // ---- activity log actions ----
  'Status changed': 'تغيير حالة',
  'File uploaded': 'رفع ملف',
  'File version deleted': 'حذف نسخة',
  'Portal link created': 'إنشاء رابط بوابة',
  'Portal link revoked': 'إلغاء رابط بوابة',
  'Plan changed': 'تغيير خطة',
  'Demo data added': 'إضافة بيانات تجريبية',

  // ---- marketing: selling the product ----
  'Free plan: 3 clients, 3 active projects, unlimited feedback. Paid plans from {price} EGP per month, paid by wallet transfer — no card.':
    'الخطة المجانية: ٣ عملاء و٣ مشاريع وملاحظات بلا حدود. الخطط المدفوعة تبدأ من {price} جنيه في الشهر، الدفع بتحويل محفظة — من غير كارت.',
  'Start on Free, upgrade when the client list grows. Paid plans are paid by wallet transfer, confirmed by hand, usually within a few hours.':
    'ابدأ مجانًا، وارقّي لما العملاء يزيدوا. الدفع بتحويل محفظة وبيتأكد بإيد، عادةً في خلال كام ساعة.',
  'Prices are in Egyptian pounds. Payment is a wallet transfer confirmed by hand, and cancelling is free — the plan drops to Free at the end of the period you paid for.':
    'الأسعار بالجنيه المصري. الدفع تحويل على المحفظة وبيتأكد بإيد، والإلغاء مجاني — الخطة ترجع مجانية في آخر الفترة اللي دفعتها.',
  'Why not just WhatsApp and Drive?': 'ليه مش واتساب ودرايف وخلاص؟',
  'They are free and everyone has them. The cost shows up later, when nobody can find which version the client approved.':
    'الاتنين مجانيين وكل الناس بتستخدمهم. التكلفة بتظهر بعدين، لما محدش يعرف يلاقي أنهي نسخة العميل وافق عليها.',
  'The thing that goes wrong': 'الحاجة اللي بتتعبك',
  'WhatsApp + Drive': 'واتساب + درايف',
  'Which version did they approve?': 'وافق على أنهي نسخة؟',
  'Scroll the chat until you find it': 'تقلّب في الشات لحد ما تلاقيها',
  'One approved version, stored with the name and the time': 'نسخة واحدة معتمدة، محفوظة بالاسم والوقت',
  'Client feedback': 'ملاحظات العميل',
  'Voice notes and screenshots of the timeline': 'رسايل صوتية وسكرين شوت من التايم لاين',
  'A comment pinned to the exact second of the video': 'كومنت متعلّق على الثانية بالظبط في الفيديو',
  'Client access': 'وصول العميل',
  'A shared folder with everything in it': 'فولدر مشترك فيه كل حاجة',
  'One private link per client, showing only their project': 'لينك خاص لكل عميل، بيشوف فيه مشروعه بس',
  'Proof of approval': 'إثبات الموافقة',
  'A thumbs up somewhere in the chat': 'لايك في مكان ما في الشات',
  'A record you can open months later': 'سجل تقدر تفتحه بعد شهور',
  'What your client actually sees': 'اللي عميلك بيشوفه بالظبط',
  'No account, no app to install, no password. One link opens on any phone.': 'من غير حساب، من غير تطبيق يتركّب، من غير باسورد. لينك واحد بيفتح على أي موبايل.',
  'The project, its files and every version, side by side': 'المشروع وملفاته وكل نسخة جنب التانية',
  'A comment box pinned to the second they mean': 'خانة كومنت متعلّقة على الثانية اللي يقصدها',
  'One approve button, and the record is written': 'زرار موافقة واحد، والسجل بيتكتب',
  'Only their project — nothing else in the workspace': 'مشروعه بس — مفيش أي حاجة تانية في مساحة العمل',
  'For Layla at Northwind Studio': 'لـ ليلى في نورث ويند ستوديو',
  'Uploaded today': 'اترفعت النهاردة',
  'Approve v3': 'اعتماد النسخة ٣',
  'Can we hold the logo two seconds longer?': 'ينفع نمسك اللوجو ثانيتين زيادة؟',
  'Layla · pinned to 00:14': 'ليلى · متعلّق على ٠٠:١٤',
  'v2 approved': 'النسخة ٢ معتمدة',
  'By Layla, 3 Dec 2026': 'من ليلى، ٣ ديسمبر ٢٠٢٦',
  'Before you pay, three straight answers': 'قبل ما تدفع، ٣ إجابات على المكشوف',
  'Payment is a wallet transfer': 'الدفع تحويل على المحفظة',
  '— you send the amount to the wallet number on your billing page, submit the transfer reference, and the plan moves when it is confirmed by hand, usually within a few hours. No card is stored and nothing is charged automatically.':
    '— بتحوّل المبلغ على رقم المحفظة اللي في صفحة الفواتير، وتبعت رقم العملية، والخطة بتتغير لما يتأكد بإيد، عادةً في خلال كام ساعة. مفيش كارت محفوظ ومفيش خصم تلقائي.',
  'Notifications live inside the app': 'الإشعارات جوه التطبيق',
  '— new feedback, approvals and status changes appear in the app and on the dashboard. No email is sent yet.':
    '— الملاحظات الجديدة والموافقات وتغيير الحالة بتظهر جوه التطبيق وفي لوحة التحكم. مفيش إيميل بيتبعت لحد دلوقتي.',
  'Arabic and English': 'عربي وإنجليزي',
  '— the whole interface is translated, right to left in Arabic, and the switch sits in the header of every page.':
    '— الواجهة كلها مترجمة، ومن اليمين للشمال بالعربي، والتبديل موجود في هيدر كل صفحة.',
  'Start on Free. Paid plans are paid by wallet transfer and confirmed by hand, usually within a few hours.':
    'ابدأ مجانًا. الخطط المدفوعة بتتدفع بتحويل محفظة وبتتأكد بإيد، عادةً في خلال كام ساعة.',
  'No card, and no automatic charge.': 'من غير كارت ومن غير خصم تلقائي.',
  'You send the amount to the wallet number, submit the transfer reference, and the plan moves as soon as it is confirmed by hand. Cancelling is free: the plan drops to Free at the end of the period you paid for.':
    'بتحوّل المبلغ على رقم المحفظة، وتبعت رقم العملية، والخطة بتتغير أول ما يتأكد بإيد. الإلغاء مجاني: الخطة ترجع مجانية في آخر الفترة اللي دفعتها.',
  'Pay by wallet transfer: send the amount to the number shown on your billing page, submit the transfer reference, and the plan moves when it is confirmed by hand. Cancelling is free, and the first payment can be refunded within 7 days.':
    'الدفع بتحويل على المحفظة: حوّل المبلغ على الرقم اللي في صفحة الفواتير، وابعت رقم العملية، والخطة بتتغير لما يتأكد بإيد. الإلغاء مجاني، وأول دفعة بتترجع لو طلبت في خلال ٧ أيام.',

  // ---- manual wallet payments (billing) ----
  'wallet payment': 'دفع بالمحفظة',
  'Wallet payment is open.': 'الدفع بالمحفظة مفتوح.',
  'Send the amount to {number} ({name}), then submit the transfer reference below. We confirm it by hand, usually within a few hours, and your plan switches as soon as it is confirmed.':
    'حوّل المبلغ على {number} ({name})، وبعدها ابعت رقم العملية اللي تحت. إحنا بنأكد التحويل بإيدنا، عادةً في خلال كام ساعة، والخطة بتتغير أول ما يتأكد.',
  'Checkout is closed for now.': 'الدفع مقفول حاليًا.',
  'Card checkout needs a payment provider account. Wallet transfer is built and waiting to be switched on, so no upgrade can be charged or granted yet.':
    'الدفع بالكارت محتاج حساب مزوّد دفع. التحويل على المحفظة جاهز ومستني التفعيل، فمفيش ترقية بتتحصل ولا بتتفعّل لحد ساعتها.',
  'Payment request under review': 'طلب دفع تحت المراجعة',
  '{plan} · {amount} EGP · reference {ref}': '{plan} · {amount} جنيه · رقم العملية {ref}',
  Pending: 'قيد المراجعة',
  Confirmed: 'مؤكد',
  Rejected: 'مرفوض',
  'Moved to the Free plan': 'تم التحويل للخطة المجانية',
  'A request is already waiting': 'فيه طلب مستني بالفعل',
  'Pay by wallet': 'ادفع بالمحفظة',
  'Checkout closed': 'الدفع مقفول',
  'Your payment requests': 'طلبات الدفع بتاعتك',
  Amount: 'المبلغ',
  Reference: 'رقم العملية',
  Sent: 'تاريخ الإرسال',
  '{n} months': '{n} شهور',
  'Prices are shown in Egyptian pounds for wallet transfer. Cancelling is free: tell us before the next period and the plan drops to Free at the end of it.':
    'الأسعار بالجنيه المصري للتحويل على المحفظة. الإلغاء مجاني: قوللنا قبل الفترة الجديدة والخطة ترجع مجانية في آخر الفترة المدفوعة.',
  'Refund & cancellation policy': 'سياسة الاسترجاع والإلغاء',
  'Pay by wallet — {plan}': 'الدفع بالمحفظة — {plan}',
  'I sent the transfer': 'حوّلت المبلغ',
  '1. Send this amount': '١. حوّل المبلغ ده',
  '2. To this wallet number': '٢. على رقم المحفظة ده',
  Months: 'عدد الشهور',
  'Pay for several months at once if you prefer.': 'تقدر تدفع كذا شهر مرة واحدة لو تحب.',
  'Name on the transfer': 'الاسم اللي على التحويل',
  'Phone you sent from': 'الرقم اللي حوّلت منه',
  'The wallet number the money left from.': 'رقم المحفظة اللي الفلوس خرجت منه.',
  'Transfer reference': 'رقم عملية التحويل',
  'The transaction number from the wallet message. We match on this.': 'رقم العملية اللي في رسالة المحفظة. إحنا بنطابق عليه.',
  'Request sent. We will confirm your transfer.': 'تم إرسال الطلب. هنأكد التحويل.',
  'This page refreshes by itself until the confirmation arrives.': 'الصفحة دي بتتحدّث لوحدها لحد ما التأكيد يوصل.',
  'Transfer confirmed. You are now on the {plan} plan.': 'تم تأكيد التحويل. خطتك دلوقتي {plan}.',
  'Your payment request was rejected. The note is in your requests list below.': 'طلب الدفع اترفض. السبب مكتوب في قائمة طلباتك تحت.',
  'Wallet payment is not open yet.': 'الدفع بالمحفظة لسه مفتوحش.',

  // ---- admin: payment requests ----
  'Payment requests': 'طلبات الدفع',
  'Confirm wallet transfers by hand. Approving moves the plan.': 'أكّد تحويلات المحفظة بإيدك. الموافقة بتحرّك الخطة.',
  'No payment requests': 'مفيش طلبات دفع',
  'Requests sent from the billing page land here.': 'الطلبات اللي بتتبعت من صفحة الفواتير بتظهر هنا.',
  Sender: 'المُحوِّل',
  Reject: 'رفض',
  'Payment confirmed': 'تم تأكيد الدفع',
  '{n} waiting for confirmation': '{n} مستني تأكيدك',
  'Confirm a wallet transfer below and the workspace plan moves at once.': 'أكّد تحويل المحفظة من تحت وخطة مساحة العمل بتتغير على طول.',
  'This list refreshes by itself every few seconds.': 'القائمة دي بتتحدّث لوحدها كل كام ثانية.',
  'New payment request from {workspace}': 'طلب دفع جديد من {workspace}',
  'Request rejected': 'تم رفض الطلب',

  // ---- refund policy page ----
  'Refund policy': 'سياسة الاسترجاع',
  '1. What you pay for': '١. بتدفع مقابل إيه',
  'Paid plans are billed in Egyptian pounds for the period you choose: one month or several months in advance. The plan limits and the price for each plan are shown on the pricing page and on the billing page before you pay.':
    'الخطط المدفوعة بتتحسب بالجنيه المصري للفترة اللي تختارها: شهر واحد أو كذا شهر مقدمًا. حدود كل خطة وسعرها معروضين في صفحة الأسعار وفي صفحة الفواتير قبل ما تدفع.',
  '2. How a wallet payment works': '٢. التحويل على المحفظة بيشتغل إزاي',
  'You send the amount to the wallet number shown on your billing page, then submit the transfer reference. We match the transfer by hand and switch your plan when it is confirmed, usually within a few hours and at most two working days. No card is stored and nothing is charged automatically.':
    'بتحوّل المبلغ على رقم المحفظة اللي في صفحة الفواتير، وبعدها تبعت رقم العملية. إحنا بنطابق التحويل بإيدنا وبنغيّر خطتك أول ما يتأكد، عادةً في خلال كام ساعة وأقصى حد يومين عمل. مفيش كارت محفوظ ومفيش خصم تلقائي.',
  '3. Cancelling': '٣. الإلغاء',
  'You can cancel at any time and it costs nothing. The paid plan stays active until the end of the period you already paid for, then the workspace drops to the Free plan. Your data stays, and the Free plan limits apply.':
    'تقدر تلغي في أي وقت ومن غير أي تكلفة. الخطة المدفوعة تفضل شغالة لآخر الفترة اللي دفعتها، وبعدها مساحة العمل ترجع للخطة المجانية. بياناتك بتفضل زي ما هي، وحدود الخطة المجانية هي اللي تسري.',
  '4. Refunds': '٤. الاسترجاع',
  'First payment: ask within 7 days of activation and you get a full refund, no questions asked. After 7 days there is no refund for the current month. If you paid for several months in advance, the remaining full months are refunded when you ask before they start.':
    'أول دفعة: اطلب في خلال ٧ أيام من التفعيل وهتاخد المبلغ كامل من غير أي أسئلة. بعد ٧ أيام مفيش استرجاع للشهر الحالي. ولو دفعت كذا شهر مقدمًا، الشهور الكاملة الباقية بتترجع لو طلبت قبل ما تبدأ.',
  '5. Wrong or duplicate transfers': '٥. التحويل الغلط أو المكرر',
  'A transfer sent to a different number than the one shown on the billing page cannot be matched and cannot be recovered by us. If you send twice for the same period, the extra amount is refunded in full.':
    'أي تحويل على رقم غير اللي في صفحة الفواتير مش بنقدر نطابقه ولا نرجعه. ولو حوّلت مرتين عن نفس الفترة، المبلغ الزيادة بيترجع كامل.',
  '6. How long a refund takes': '٦. الاسترجاع بياخد قد إيه',
  'Refunds go back to the wallet number the money came from, normally within 14 days of approval.':
    'الاسترجاع بيرجع على نفس رقم المحفظة اللي الفلوس جت منه، عادةً في خلال ١٤ يوم من الموافقة.',
  '7. How to ask': '٧. بتطلب إزاي',
  'Send your request to the same wallet number you paid ({number}) from the phone you used, and include the workspace email and the transfer reference.':
    'ابعت طلبك على نفس رقم المحفظة اللي دفعت عليه ({number}) من نفس التليفون، واذكر إيميل مساحة العمل ورقم عملية التحويل.',
  'Payments are not open yet. This policy takes effect on the day wallet payments open, and the contact details will be shown here and on the billing page at that point.':
    'الدفع لسه مفتوحش. السياسة دي بتسري من يوم ما الدفع بالمحفظة يفتح، وبيانات التواصل هتظهر هنا وفي صفحة الفواتير وقتها.',
}

export function getLang(): Lang {
  return current
}

export function locale(): string {
  return current === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB'
}

export function t(text: string, vars?: Record<string, string | number>): string {
  const out = current === 'ar' ? AR[text] ?? text : text
  if (!vars) return out
  let s = out
  for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v))
  return s
}

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'en', setLang: () => {} })
export const useLang = () => useContext(Ctx)

function initialLang(): Lang {
  try {
    const q = new URLSearchParams(window.location.search)
    const hashQuery = window.location.hash.includes('?') ? new URLSearchParams(window.location.hash.split('?')[1]) : null
    const asked = q.get('lang') || hashQuery?.get('lang')
    if (asked === 'ar' || asked === 'en') return asked
    const stored = localStorage.getItem(STORE_KEY)
    if (stored === 'ar' || stored === 'en') return stored
    return navigator.language?.toLowerCase().startsWith('ar') ? 'ar' : 'en'
  } catch {
    return 'en'
  }
}

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  current = lang
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try { localStorage.setItem(STORE_KEY, lang) } catch { /* private mode */ }
  }, [lang])
  const setLang = useCallback((l: Lang) => setLangState(l), [])
  const value = useMemo(() => ({ lang, setLang }), [lang, setLang])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** Small two-state language switch. Shows the language you would switch to. */
export function LangToggle({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLang()
  const next: Lang = lang === 'ar' ? 'en' : 'ar'
  return (
    <button
      type="button"
      className={`lang-toggle ${compact ? 'compact' : ''}`}
      onClick={() => setLang(next)}
      title={t('Switch language')}
      aria-label={t('Switch language')}
    >
      {next === 'ar' ? 'العربية' : 'English'}
    </button>
  )
}
