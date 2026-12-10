# -*- coding: utf-8 -*-
"""Report text: cover details, chapter 1, chapter 2 requirements, chapter 3, chapter 4 general text, references."""

PROJECT_TITLE = 'CafeDash: Online Café Food Ordering and Delivery System'
PROGRAMME = 'DFTY2S2'
GROUP = 'G3'
TUTOR = 'LOH JIA SHOU'
SUBMITTED = '11 December 2026'

MEMBERS = [
    dict(name='Chong Meng Wei', id='25WMD03190', pct='33.33', mods=['M1', 'M2', 'M3'],
         unique='Points-based reward voucher redemption (Process 1.5)',
         doc=['Chapter 1 – Project Ideation and Development (all sections)',
              'Chapter 2 – Data Flow Diagrams (Context Diagram, Diagram 0 and Diagram 1)',
              'Activity diagrams, mockups, module write-ups, test plans and user manual for Modules 1, 2 and 3',
              'Proof-reading and formatting of the whole report'],
         prog=['Module 1 Customer Profile & Loyalty (register, profile, addresses, deactivate, points & tiers)',
               'Module 2 Promotional Vouchers & Discounts (promotion board, create / edit / pause / delete)',
               'Module 3 Admin User & Staff Management (staff accounts, roles, members, suspend / reactivate)',
               'Unique feature: redeem loyalty points for reward vouchers (transaction-safe)',
               'Team: system architecture, master page layout and role-based navigation bar / side bar']),
    dict(name='Khoo Zong Zhe', id='25WMD03099', pct='33.33', mods=['M4', 'M5', 'M6'],
         unique='Live delivery tracking map with estimated arrival time (Process 5.5)',
         doc=['Chapter 2 – ERD, UML Class Diagram, 3rd Normal Form and Data Dictionary',
              'Chapter 3 – Development Environment Setup and Three-Tier Architecture',
              'Activity diagrams, mockups, module write-ups, test plans and user manual for Modules 4, 5 and 6'],
         prog=['Module 4 Shopping Cart & Order Placement (cart, vouchers at checkout, Stripe payment)',
               'Module 5 Delivery & Driver Dispatch (assign / remove / reassign courier, courier progress)',
               'Module 6 Kitchen Order Processing (kitchen tickets, preparation status, cancel with refund)',
               'Unique feature: live delivery tracking map with courier GPS and ETA',
               'Team: system integration (cart → payment → kitchen → delivery flow) and shared database / migrations']),
    dict(name='Ong Keng Jin', id='25WMD03232', pct='33.34', mods=['M7', 'M8', 'M9'],
         unique='Automatic café rating recalculation (Process 8.5)',
         doc=['Chapter 2 – Functional and Non-Functional Requirements',
              'Chapter 4 – Project Validation, User Acceptance Testing form and References',
              'Activity diagrams, mockups, module write-ups, test plans and user manual for Modules 7, 8 and 9'],
         prog=['Module 7 Food Menu & Category (add / browse / search / edit / sold out / delete dishes)',
               'Module 8 Feedback & Ratings (submit, view, edit, reply, hide / restore reviews)',
               'Module 9 Bill & Order History (receipts, order history, billing notes, archive / restore)',
               'Unique feature: automatic café rating recalculation from visible reviews',
               'Team: shared user interface design (CSS components, toasts, modals) and final system testing']),
]

MODULES = {
    'M1': ('Customer Profile & Loyalty', 0), 'M2': ('Promotional Vouchers & Discounts', 0), 'M3': ('Admin User & Staff Management', 0),
    'M4': ('Shopping Cart & Order Placement', 1), 'M5': ('Delivery & Driver Dispatch', 1), 'M6': ('Kitchen Order Processing', 1),
    'M7': ('Food Menu & Category', 2), 'M8': ('Feedback & Ratings', 2), 'M9': ('Bill & Order History', 2),
}

# ------------------------------------------------------------------ Chapter 1
CH1 = {
    'Problem Identification': [
        ('p', 'Many independent cafés in the Klang Valley still take orders through walk-in counters, phone calls and chat messages. '
              'From interviews with café operators and our own observation as customers, the following problems were identified:'),
        ('b', ['Manual ordering is slow and error-prone. Orders taken by phone or chat are re-typed or written on paper, so items, '
               'sugar / ice levels and remarks are often missed, and the kitchen has no single queue of what to prepare next.',
               'Cafés depend on third-party delivery platforms. These platforms charge each café a commission on every order and own '
               'the customer relationship, so the café cannot run its own promotions or loyalty programme.',
               'There is no loyalty programme. Regular customers are not rewarded, so there is little reason for them to order directly '
               'from the café instead of from a competitor.',
               'Customers cannot see where their order is. After paying, a customer has to call the café to ask whether the food has '
               'been prepared or where the rider is.',
               'Feedback is scattered. Complaints arrive through social media or chat and are not tracked, replied to, or used to measure '
               'the café’s quality.',
               'Billing records are kept on paper or in a spreadsheet, so finding an old receipt, re-issuing it or recording a refund is slow.',
               'Staff access is shared. The same login is often used by managers, kitchen staff and riders, so there is no control over who '
               'can change prices, promotions or orders.']),
    ],
    'Solution Brainstorming': [
        ('p', 'The team brainstormed three possible solutions and compared them against the problems above.'),
        ('t', ['Option', 'Description', 'Advantages', 'Disadvantages'], [
            ['A. Social-media ordering', 'Take orders through WhatsApp / Instagram with a Google Form menu.', 'No development cost; customers already use these apps.',
             'Still manual; no payment, kitchen queue, tracking or loyalty; data scattered.'],
            ['B. Join a delivery platform', 'List the café on an existing food-delivery platform.', 'Large customer base; delivery handled by the platform.',
             'Commission on every order; café does not own customer data, promotions or loyalty.'],
            ['C. Own web-based ordering system (chosen)', 'Build CafeDash, a web application shared by several partner cafés, with online payment, kitchen queue, courier dispatch, tracking, loyalty, promotions, reviews and billing.',
             'No platform commission; one integrated system; cafés own their data; works on any device with a browser.',
             'Development and maintenance effort; needs online payment set-up.'],
        ]),
        ('p', 'Option C was selected. During brainstorming the team listed the features needed to solve each problem and grouped them '
              'into nine modules, three per member (see Team Member Modules In-Charge). Each member also proposed one unique feature: '
              'points-based reward vouchers (Chong Meng Wei), a live delivery tracking map with ETA (Khoo Zong Zhe) and automatic café rating '
              'recalculation (Ong Keng Jin).'),
    ],
    'Project Objectives': [
        ('p', 'The objectives of CafeDash are:'),
        ('n', ['To let customers browse café menus, add dishes with their options to a cart and pay online by card in fewer than five steps.',
               'To give every café a real-time kitchen queue so that each paid order becomes a kitchen ticket within seconds of payment.',
               'To let managers assign couriers to ready orders and let customers follow the courier on a live map with an estimated arrival time.',
               'To reward regular customers with loyalty points (1 point per RM1 spent) that can be exchanged for discount vouchers.',
               'To let managers create, schedule, pause and remove promotional vouchers with usage limits, minimum spend and per-member limits.',
               'To collect ratings and reviews on delivered orders, let staff reply and track issues, and keep each café’s rating up to date automatically.',
               'To keep an accurate electronic bill for every order, with receipt snapshots, billing notes, re-issue and archiving.',
               'To protect the system with separate staff roles (Super Admin, Manager, Kitchen Staff, Courier), hashed passwords and CSRF protection.']),
    ],
    'Cost-Benefit Analysis': [
        ('p', 'The figures below are estimates prepared by the team for one year of operation for a group of partner cafés. Development '
              'effort is valued at a notional student rate because the team did not pay for labour.'),
        ('h', 'Estimated costs (first year)'),
        ('t', ['Item', 'Type', 'Estimated cost (RM)'], [
            ['Development effort (3 members × about 200 hours × RM10 / hour, notional)', 'One-off', '6,000'],
            ['Computer equipment (members’ own laptops – already owned)', 'One-off', '0'],
            ['Software: VS Code, XAMPP (Apache, PHP, MariaDB), Git, Composer – all free / open source', 'One-off', '0'],
            ['Web hosting (shared PHP + MySQL hosting plan, about RM15 per month)', 'Recurring', '180'],
            ['Domain name (optional, about RM50 per year)', 'Recurring', '50'],
            ['Stripe card processing fee (charged per transaction by Stripe; estimated at about 3% of online sales of RM120,000)', 'Recurring', '3,600'],
            ['Maintenance and updates (about 5 hours per month × RM10)', 'Recurring', '600'],
            ['Total estimated cost', '', '10,430'],
        ]),
        ('h', 'Estimated benefits (first year)'),
        ('t', ['Benefit', 'Basis of estimate', 'Estimated value (RM)'], [
            ['Platform commission avoided', 'RM120,000 online sales per year; a delivery platform commission assumed at 25%', '30,000'],
            ['Staff time saved on taking phone / chat orders', '2 hours per day × 300 days × RM8 per hour', '4,800'],
            ['Fewer wrong orders and refunds', 'Estimated 1% of sales lost to order mistakes avoided', '1,200'],
            ['Extra repeat sales from loyalty points and vouchers', 'Assumed 5% increase in sales', '6,000'],
            ['Total estimated benefit', '', '42,000'],
        ]),
        ('p', 'Net benefit in the first year = RM42,000 − RM10,430 = RM31,570. Return on investment = 31,570 ÷ 10,430 × 100% ≈ 303%. '
              'Payback period = 10,430 ÷ (42,000 ÷ 12) ≈ 3 months. In later years the one-off development cost disappears, so the yearly '
              'cost falls to about RM4,430 while the benefits continue. The intangible benefits include better customer experience, '
              'ownership of customer data, accurate sales records and clearer staff accountability.'),
    ],
    'Project Impact and Contribution': [
        ('b', ['Cafés: a commission-free channel for online orders, their own promotions and loyalty programme, a live kitchen queue and '
               'reliable electronic bills.',
               'Customers: one place to browse several cafés, pay securely, see exactly when the food will arrive, collect points and '
               'leave feedback that is answered.',
               'Staff: each role (manager, kitchen staff, courier, super admin) sees only the screens it needs, which reduces mistakes and '
               'makes every status change traceable in the order status log.',
               'Community and local economy: supports small, independent cafés to compete with large chains by lowering their cost of '
               'selling online.',
               'Learning contribution: the team applied system analysis and design (DFD, activity diagrams, ERD, normalisation), web '
               'programming with PHP and JavaScript, database programming, payment-gateway integration and structured testing.']),
    ],
}

# ------------------------------------------------------------------ Chapter 2 requirements
NFR = [
    ('Security', ['Passwords are stored only as password_hash() (bcrypt) hashes; a password needs at least 8 characters with a letter and a number.',
                  'Every form and AJAX request carries a CSRF token that the server checks.',
                  'Each staff page and API checks the signed-in role (Super Admin, Manager, Kitchen Staff, Courier); customers can only see their own orders, reviews and addresses.',
                  'All SQL statements use prepared statements with bound parameters to prevent SQL injection; all output is HTML-escaped to prevent XSS.',
                  'Card details are entered only on Stripe’s hosted page and never reach the CafeDash server.']),
    ('Performance', ['Normal pages and API calls respond in under 2 seconds on a local network.',
                     'The kitchen queue, courier list, manager deliveries and tracking map refresh automatically every 3–5 seconds.',
                     'List pages (members, staff, reviews, bills) are paginated so they stay fast as data grows.']),
    ('Usability', ['Consistent layout, colours, buttons and messages on every page (shared master page and UI components).',
                   'Every input error is shown beside the field in plain language, and every successful action shows a toast message.',
                   'Destructive actions (delete, deactivate, cancel ticket, archive) ask for confirmation first.',
                   'The site works on desktop and mobile browsers (responsive layout).']),
    ('Reliability and integrity', ['Payment, voucher redemption, ticket cancellation and refunds run inside database transactions so data is never half-saved.',
                                  'Receipts store a snapshot of dish names and prices, so later menu changes do not alter old bills.',
                                  'Every order status change is written to Order_Status_Log with the staff member and time.']),
    ('Compatibility', ['Runs on Apache with PHP 8.2 and MariaDB 10.4 or later (XAMPP on Windows for development).',
                       'Supports current versions of Chrome, Edge and Firefox.']),
    ('Maintainability', ['Code is split into page controllers, JSON APIs and shared service files; database changes are delivered as re-runnable migration scripts.',
                         'Source code is managed with Git and GitHub, with one branch per member and pull requests to merge work.']),
]

# ------------------------------------------------------------------ Chapter 3
DEV_ENV = {
    'Type of Application Development Selected': [
        ('p', 'CafeDash is a Web Application. It runs on a web server and is used through a web browser on a computer or smartphone, '
              'so customers do not need to install anything. Staff (managers, kitchen staff and couriers) use the same application through '
              'their own role-based screens.'),
    ],
    'Software and Tools Used': [
        ('t', ['Software / tool', 'Version', 'Purpose'], [
            ['Visual Studio Code', '1.9x', 'Source code editor'],
            ['XAMPP (Apache, PHP, MariaDB, phpMyAdmin)', '8.2.12', 'Local web server, PHP runtime and database server'],
            ['Composer', '2.x', 'Install PHP libraries (Stripe PHP SDK, PHPMailer)'],
            ['Git and GitHub', '2.x', 'Version control and team collaboration (branches and pull requests)'],
            ['Stripe (test mode)', 'stripe-php 11', 'Online card payment (Stripe Checkout) and refunds'],
            ['PHPMailer', '7.0', 'Sending e-mails such as password reset links'],
            ['Leaflet + OpenStreetMap', '1.9.4', 'Live delivery tracking map'],
            ['GSAP', '3.x', 'Page and component animations'],
            ['Google Chrome / Microsoft Edge', 'Latest', 'Testing and debugging (DevTools)'],
            ['Mermaid', '11 / 12', 'Drawing the DFDs, activity diagrams, ERD and class diagram'],
            ['HTML / CSS wireframe kit (made by the team)', '–', 'Low-fidelity mockups of every screen'],
            ['Microsoft Word', '365', 'Writing this report'],
        ]),
    ],
    'Programming Language Used': [
        ('b', ['PHP 8.2 – server-side logic: page controllers, JSON APIs, validation, sessions, database access and Stripe integration.',
               'JavaScript (ES2020) – client-side behaviour: AJAX calls with fetch(), the cart drawer, modals, live refresh of the kitchen and courier screens, and the Leaflet map.',
               'HTML5 – page structure and forms.',
               'CSS3 – styling with CSS custom properties (design tokens), Flexbox and Grid for the responsive layout.',
               'SQL – table definitions, migrations and all queries (MariaDB dialect).']),
    ],
    'Database Used': [
        ('p', 'The system uses MariaDB (MySQL-compatible) with the database name cafedash_db. The database contains 20 tables in the '
              'design (see the ERD and data dictionary in Chapter 2) using the InnoDB engine with foreign-key constraints and the utf8mb4 '
              'character set so café and dish names with accents (for example “Cafés”) are stored correctly. phpMyAdmin is used to inspect data '
              'and run the migration scripts in the SQL folder.'),
    ],
    'Multi-Tier Architecture (Three-Tier Model)': [
        ('p', 'CafeDash follows the three-tier model shown in the figure below.'),
        ('b', ['Presentation tier: the pages that run in the browser – HTML generated by PHP, styled with CSS and made interactive with JavaScript. '
               'The browser sends form posts and fetch() requests and shows the HTML or JSON that comes back.',
               'Application (business logic) tier: Apache with PHP 8.2. Page controllers build pages, JSON APIs under api/ and tracking/api/ handle '
               'each action, and shared service files (cart, payments, promo, reviews, loyalty) hold the business rules such as pricing, '
               'voucher checks, point balances and rating recalculation. Security checks (session, role, CSRF) also happen here.',
               'Data tier: the MariaDB database cafedash_db plus the dish and café photos stored in the material folder. Only the application tier '
               'talks to the database, always through prepared statements.']),
        ('img', 'Diagrams/Three_Tier_Architecture.png', 'Three-tier architecture of CafeDash', 4.6),
    ],
    'Other Relevant Topics: Source Control and Payment Test Mode': [
        ('p', 'The team used a shared GitHub repository. Each member worked on a personal branch (for example “paokengki”, “Zerry”) and merged '
              'into main through pull requests so that changes could be reviewed. Database changes were written as additive, re-runnable migration '
              'scripts (for example SQL/migration_v10_bills_menu.sql) so every member could update their local database safely.'),
        ('p', 'Online payment uses Stripe in test mode. No real money is charged: testers use Stripe’s published test cards such as 4242 4242 4242 4242 '
              '(successful payment) and 4000 0000 0000 0002 (card declined). The Stripe secret keys are stored in config/stripe.php, which is '
              'excluded from Git.'),
    ],
}

TEAM_CODING = {
    'Master Pages': [
        ('p', 'All pages share one master layout, app/layout/master.php. A page calls layout_start() with its title, the active navigation item and '
              'any extra CSS files, prints its own content, and then calls layout_end() with its JavaScript files. The master page outputs the HTML '
              'head (fonts, shared CSS, CSRF meta tag), the navigation bar or side bar for the signed-in role, the toast container, and the shared '
              'scripts. This keeps every screen consistent and means a change to the header or footer is made in one place.'),
        ('code', "<?php\nrequire __DIR__ . '/../app/layout/master.php';\nrequire_staff(ADMIN_ROLES);            // only Managers and Super Admins\n\nlayout_start(['title' => 'Bills & receipts', 'nav' => 'admin', 'active' => 'bills',\n             'styles' => ['pages/admin.css', 'pages/shop.css']]);\n?>\n<div class=\"page-head\"> … page content … </div>\n<?php layout_end(['assets/js/pages/admin-bills.js']);"),
        ('p', 'Kitchen and courier dashboards reuse the same master page with their own reduced side bar, and the sign-in pages use a separate '
              'auth_visual.php layout with an illustration on the left.'),
    ],
    'Navigation': [
        ('p', 'Navigation depends on who is signed in. Guests and customers see a top navigation bar (Cafés, Orders, Dashboard, My reviews, Feedback, '
              'the cart button and Sign in / Sign out). Managers and Super Admins see a side bar in the control panel (Overview, Promotions, Cafés & menu, '
              'Café applications, Members, Feedback, Reviews & ratings, Bills & receipts, Live Orders, Messages and – for Super Admin only – Staff & roles). '
              'Kitchen staff see only Kitchen orders and Messages, and couriers see only My deliveries and Messages. The links are built from one '
              'list in the master page that is filtered by role, and every page also checks the role on the server, so hiding a link is never the only protection.'),
        ('img', 'Diagrams/Navigation_Site_Map.png', 'Role-based navigation map of CafeDash', 6.3),
    ],
    'System User Interface (UI) Design': [
        ('p', 'The team agreed on one design system so that all nine modules look and behave the same:'),
        ('b', ['Design tokens: colours, radius, spacing and fonts are CSS custom properties in assets/css/base.css (dark “glass” theme with an '
               'orange-to-purple accent gradient).',
               'Shared components: buttons, inputs, selects, pills (status badges), cards, tables with toolbars and pagination, modals and the '
               'cart drawer are defined once in assets/css/components and reused by every module.',
               'Shared JavaScript helpers in assets/js/core: CD.api() for AJAX calls with the CSRF token, CD.ajaxForm() for forms that show field '
               'errors returned by the server, CD.toast() for success / error messages, CD.confirm() for confirmation dialogs (optionally with an '
               'input, such as a reason or password) and CD.menu() for row action menus.',
               'Messages: errors are shown in red under the field and in a red toast; successes are shown in a green toast. Wording is short and '
               'tells the user what to do, for example “Malaysian postcodes have 5 digits.”']),
        ('code', "// assets/js/core/ui.js – every form in the system is wired the same way\nCD.ajaxForm = (form, endpoint, opts = {}) => {\n  form.addEventListener('submit', async (ev) => {\n    ev.preventDefault();\n    CD.clearErrors(form);\n    try {\n      const data = await CD.api(endpoint, new FormData(form));\n      opts.onSuccess && opts.onSuccess(data, form);\n    } catch (err) {\n      if (err.fields) CD.showErrors(form, err.fields);   // message under each field\n      CD.toast(err.message, 'error');\n    }\n  });\n};"),
    ],
    'Database Programming': [
        ('p', 'All database access goes through a few helper functions in app/bootstrap.php. db() opens one mysqli connection per request '
              '(utf8mb4, Malaysia time zone +08:00), and q(), q_one() and q_all() run prepared statements with bound parameters. Because no SQL '
              'string is ever built from user input, SQL injection is prevented throughout the system.'),
        ('code', "function q(string $sql, array $params = []): mysqli_stmt {\n    $stmt = db()->prepare($sql);\n    if ($params) {\n        $types = '';\n        foreach ($params as $p) {     // int → i, float → d, else s\n            $types .= is_int($p) ? 'i' : (is_float($p) ? 'd' : 's');\n        }\n        $stmt->bind_param($types, ...$params);\n    }\n    $stmt->execute();\n    return $stmt;\n}\nfunction q_one(string $sql, array $params = []): ?array {\n    $rows = q_all($sql, $params);   // all rows as arrays\n    return $rows[0] ?? null;\n}"),
        ('p', 'Every JSON API follows the same pattern: api_start() accepts only POST requests with a valid CSRF token, the page checks the signed-in user or staff role, the input is validated, and json_out() '
              'returns {ok, data, error}. Field errors are returned as data.fields so the browser can show them under the right inputs. Operations '
              'that change several tables – checkout, voucher redemption, kitchen cancellation with refund, completing an order – use '
              'db()->begin_transaction(), commit() and rollback() so that the data stays consistent if anything fails.'),
        ('code', "// api/admin/bills.php (simplified)\n$e = [];\nif (mb_strlen($note) > 255) $e['Billing_note'] = 'Keep the note under 255 characters.';\nelseif ($note !== '' && mb_strlen($note) < 3) $e['Billing_note'] = 'Write at least 3 characters, or leave it empty.';\nif ($e) json_out(false, ['fields' => $e], reset($e), 422);\nq('UPDATE Payment SET Billing_note = ?, Receipt_reissued_at = IF(?, NOW(), Receipt_reissued_at) WHERE Payment_ID = ?',\n  [$note === '' ? null : $note, $reissue ? 1 : 0, $id]);\njson_out(true, bill_row($id), 'Bill updated and receipt re-issued.');"),
    ],
    'Shared Data and Module Integration': [
        ('p', 'The nine modules share data through the common tables, which is how the modules interact:'),
        ('b', ['Food (Module 7) is read by the cart (Module 4) for current prices and availability; a dish marked Sold Out cannot be added to a cart.',
               'Checkout (Module 4) creates Payment and Payment_Item rows, which become the receipt (Module 9) and the kitchen tickets (Module 6).',
               'When the kitchen marks an order Ready for Pickup (Module 6), it appears in the manager’s Ready list for courier assignment (Module 5).',
               'When the customer completes a delivered order (Module 5), Payment.Completed_at is set and the loyalty points become available (Module 1).',
               'Promotions created by managers (Module 2) appear as vouchers at checkout (Module 4) and as rewards that customers buy with points (Module 1).',
               'Only delivered orders can be reviewed (Module 8), and each review change updates the café rating shown on the menu pages (Module 7).',
               'Staff accounts and roles (Module 3) decide who can open the kitchen, courier, promotions, menu, reviews and bills screens.']),
    ],
    'Security': [
        ('b', ['Sessions: customers and staff are stored in separate session keys; signing out clears both.',
               'CSRF: every page has a csrf-token meta tag; CD.api() sends it in the X-CSRF-Token header and the server rejects requests without it.',
               'Roles: require_staff(ADMIN_ROLES) and in_array($staff[\'Role\'], …) checks protect every staff page and API.',
               'Passwords: password_hash() / password_verify(); temporary staff passwords are shown only once.',
               'Output escaping: e() wraps htmlspecialchars() in PHP and esc() is used in JavaScript templates.']),
    ],
}

# ------------------------------------------------------------------ Chapter 4 general
VALIDATION = [
    ('p', 'Project validation checks that CafeDash solves the problems identified in Chapter 1 and meets the objectives. The team validated the '
          'system in four ways:'),
    ('n', ['Requirement traceability – every functional requirement in Chapter 2 was mapped to a process (1.1 – 9.4), an activity diagram and a test '
           'case in the Software Test Plan below, so no requirement was left untested.',
           'Unit and module testing – each member tested every process of their own modules with at least one valid and one invalid set of test '
           'data, captured the screen before and after, and compared the actual output with the expected output.',
           'Integration testing – the team ran complete orders through all modules: a customer added dishes and a voucher, paid with a Stripe test '
           'card, the kitchen accepted and prepared the ticket, the manager assigned and reassigned a courier, the courier delivered with GPS on, '
           'the customer completed the order, earned points, redeemed a reward and reviewed the order, and the manager replied to the review and '
           'updated the bill. A second and third order were cancelled by the kitchen to verify the Stripe refund, and the refunded bill was archived and restored.',
           'User acceptance testing – the UAT form in Section 4.3 is to be completed by real users (customers, a manager, kitchen staff and a courier) '
           'to confirm the system is acceptable for use.']),
    ('p', 'Defects found during testing were fixed before the final screenshots were taken. Examples: editing a dish cleared its hidden café ID; '
          'kitchen order times were shown eight hours off because database times (Malaysia time) were read as UTC; the kitchen summary counters '
          'did not count tickets; and an error on the star-rating field stopped the review form from showing its messages. Each was corrected and re-tested.'),
    ('p', 'Test environment: Windows 11, XAMPP 8.2.12 (Apache, PHP 8.2.12, MariaDB), Microsoft Edge, Stripe test mode, screen size 1366 × 768 / 1366 × 820. '
          'Test accounts and orders created for testing were removed from the database after the screenshots were taken.'),
]

UAT_INTRO = ('User Acceptance Testing will be carried out by representatives of each type of user. Each tester performs the tasks below on the finished '
             'system without help, then records whether the result was acceptable and any comments. The results are left blank on purpose; '
             'they will be filled in by the testers during the UAT session.')

UAT_TESTERS = ['Customer', 'Manager', 'Super Admin', 'Kitchen Staff', 'Courier']

REFERENCES = [
    'Apache Friends. (n.d.). XAMPP Apache + MariaDB + PHP + Perl. Retrieved December 1, 2026, from https://www.apachefriends.org/',
    'GreenSock. (n.d.). GSAP documentation. Retrieved December 1, 2026, from https://gsap.com/docs/',
    'Leaflet. (2023). Leaflet: An open-source JavaScript library for interactive maps (Version 1.9.4) [Computer software]. https://leafletjs.com/',
    'MariaDB Foundation. (n.d.). MariaDB Server documentation. Retrieved December 1, 2026, from https://mariadb.com/kb/en/documentation/',
    'Mermaid. (n.d.). Mermaid user guide. Retrieved December 1, 2026, from https://mermaid.js.org/intro/',
    'OpenStreetMap contributors. (n.d.). OpenStreetMap. Retrieved December 1, 2026, from https://www.openstreetmap.org/',
    'OWASP Foundation. (n.d.). Cross-site request forgery prevention cheat sheet. Retrieved December 1, 2026, from https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html',
    'PHPMailer. (n.d.). PHPMailer: The classic email sending library for PHP [Computer software]. GitHub. https://github.com/PHPMailer/PHPMailer',
    'Royal Malaysian Customs Department. (n.d.). Sales and service tax (SST). Retrieved December 1, 2026, from https://mysst.customs.gov.my/',
    'Sommerville, I. (2016). Software engineering (10th ed.). Pearson.',
    'Stripe. (n.d.). Stripe Checkout. Stripe Docs. Retrieved December 1, 2026, from https://docs.stripe.com/payments/checkout',
    'Stripe. (n.d.). Testing. Stripe Docs. Retrieved December 1, 2026, from https://docs.stripe.com/testing',
    'The PHP Group. (n.d.). PHP manual. Retrieved December 1, 2026, from https://www.php.net/manual/en/',
    'Valacich, J. S., & George, J. F. (2020). Modern systems analysis and design (9th ed.). Pearson.',
]
