// What the simulated runner can "find". Classes in scope (PROTOTYPE_BRIEF.md): SQL injection,
// broken access control, authentication flaws and path traversal. Everything here is invented sample text.

const d = (s) => s.split('\n').map((l) => [l[0] === '@' ? '@' : l[0], l.slice(1)]);

export const VULNS = {
  sqli: {
    key: 'sqli', kind: 'SQL injection', short: 'SQL injection', endpoint: '/rest/user/login', slug: 'sqli-login', file: 'routes/login.ts',
    exploit: 'Login bypass with a crafted email value.',
    confirmLines: ['Exploit reproduced: signed in as admin with a crafted email', 'Evidence saved: request, response, screenshot'],
    request: "POST /rest/user/login HTTP/1.1\nHost: juice-shop.local\nContent-Type: application/json\n\n{\"email\": \"' OR 1=1--\", \"password\": \"x\"}",
    response: "HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\"authentication\": {\"token\": \"eyJhbGciOi…\", \"umail\": \"admin@juice-sh.op\"}}",
    variants: ["admin@juice-sh.op'--", "' UNION SELECT * FROM Users--", "x' OR 'a'='a"],
    fixSummary: 'Replaced the string-built login query with a parameterised query.',
    functional: ['Sign in with a valid account', 'Sign in rejected with a wrong password', 'Bot-login prevention still blocks scripted sign-ins'],
    failCheck: 'Sign in with a valid account',
    diffs: [d(`@@ -31,9 +31,13 @@ module.exports = function login () {
   return (req, res, next) => {
     verifyPreLoginChallenges(req)
-    models.sequelize.query(\`SELECT * FROM Users WHERE email = '\${req.body.email || ''}' AND password = '\${security.hash(req.body.password || '')}' AND deletedAt IS NULL\`, { model: UserModel, plain: true })
+    models.sequelize.query('SELECT * FROM Users WHERE email = $1 AND password = $2 AND deletedAt IS NULL', {
+      bind: [req.body.email || '', security.hash(req.body.password || '')],
+      model: UserModel,
+      plain: true
+    })
       .then((authenticatedUser) => {
         const user = utils.queryResultToJson(authenticatedUser)`),
    d(`@@ -31,9 +31,14 @@ module.exports = function login () {
   return (req, res, next) => {
     verifyPreLoginChallenges(req)
-    models.sequelize.query(\`SELECT * FROM Users WHERE email = '\${req.body.email || ''}' AND password = '\${security.hash(req.body.password || '')}' AND deletedAt IS NULL\`, { model: UserModel, plain: true })
+    const email = String(req.body.email || '').trim().toLowerCase()
+    UserModel.findOne({
+      where: { email, password: security.hash(req.body.password || ''), deletedAt: null }
+    })
       .then((authenticatedUser) => {
-        const user = utils.queryResultToJson(authenticatedUser)
+        const user = utils.queryResultToJson(authenticatedUser)
+        if (!user.data?.id) return res.status(401).send(res.__('Invalid email or password.'))`)],
  },
  bac: {
    key: 'bac', kind: 'Broken access control', short: 'Access control', endpoint: '/rest/basket/:id', slug: 'bac-basket', file: 'routes/basket.ts',
    exploit: 'Another user’s basket can be read by changing the basket ID.',
    confirmLines: ['Exploit reproduced: another user’s basket returned by ID', 'Evidence saved: request, response, screenshot'],
    request: 'GET /rest/basket/2 HTTP/1.1\nHost: juice-shop.local\nAuthorization: Bearer <token for basket 1>',
    response: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{"status": "success", "data": {"id": 2, "UserId": 2, "Products": [ … ]}}',
    variants: ['GET /rest/basket/3', 'GET /rest/basket/02', 'PUT /api/BasketItems/7 {"BasketId": 2}'],
    fixSummary: 'Added an owner check before a basket is returned.',
    fixLine: 'Owner check added before a basket is returned',
    functional: ['Checkout as a signed-in user', 'View own basket', 'Add an item to the basket'],
    failCheck: 'Checkout as a signed-in user',
    diffs: [d(`@@ -14,7 +14,12 @@ module.exports = function retrieveBasket () {
   return (req, res, next) => {
     const id = req.params.id
-    BasketModel.findOne({ where: { id }, include: [{ model: ProductModel, paranoid: false, as: 'Products' }] })
+    const user = security.authenticatedUsers.from(req)
+    if (!user || String(user.bid) !== String(id)) {
+      return res.status(403).json({ error: 'Not your basket' })
+    }
+    BasketModel.findOne({ where: { id }, include: [{ model: ProductModel, paranoid: false, as: 'Products' }] })
+      .then((basket) => res.json(utils.queryResultToJson(basket)))`),
    d(`@@ -14,7 +14,11 @@ module.exports = function retrieveBasket () {
   return (req, res, next) => {
     const id = req.params.id
-    BasketModel.findOne({ where: { id }, include: [{ model: ProductModel, paranoid: false, as: 'Products' }] })
+    const user = security.authenticatedUsers.from(req)
+    if (!user) return res.status(401).json({ error: 'Sign in required' })
+    BasketModel.findOne({ where: { id, UserId: user.data.id }, include: [{ model: ProductModel, paranoid: false, as: 'Products' }] })
+      .then((basket) => basket ? res.json(utils.queryResultToJson(basket)) : res.status(403).json({ error: 'Not your basket' }))`)],
  },
  pt: {
    key: 'pt', kind: 'Path traversal', short: 'Path traversal', endpoint: '/ftp', slug: 'path-traversal-ftp', file: 'routes/fileServer.ts',
    exploit: 'Files outside the /ftp folder can be downloaded.',
    confirmLines: ['Exploit reproduced: package.json.bak downloaded with %2500 null byte', 'Evidence saved: request, response'],
    request: 'GET /ftp/package.json.bak%2500.md HTTP/1.1\nHost: juice-shop.local',
    response: 'HTTP/1.1 200 OK\nContent-Type: text/markdown\n\n{\n  "name": "juice-shop",\n  "version": "6.2.0-SNAPSHOT", …',
    variants: ['/ftp/..%2f..%2fpackage.json', '/ftp/eastere.gg%2500.md', '/ftp/coupons_2013.md.bak%2500.pdf'],
    fixSummary: 'Resolved the requested path and rejected anything outside /ftp.',
    functional: ['Download a file from /ftp', 'List the /ftp folder'],
    failCheck: 'Download a file from /ftp',
    diffs: [d(`@@ -18,8 +18,12 @@ function servePublicFiles () {
   return ({ params, query }, res, next) => {
     const file = params.file
-    if (!file.includes('/')) {
+    const root = path.resolve('ftp/')
+    const target = path.resolve(root, decodeURIComponent(file))
+    if (!target.startsWith(root + path.sep)) {
+      return res.status(403).send('Forbidden')
+    }
+    if (!file.includes('/')) {
       verify(file, res, next)`)],
  },
  auth: {
    key: 'auth', kind: 'Authentication flaw', short: 'Authentication', endpoint: '/rest/user/reset-password', slug: 'auth-reset', file: 'routes/resetPassword.ts',
    exploit: 'Password reset accepts unlimited guesses of the security answer.',
    confirmLines: ['Exploit reproduced: security answer guessed in 41 tries', 'Evidence saved: request log, response'],
    request: 'POST /rest/user/reset-password HTTP/1.1\nHost: juice-shop.local\nContent-Type: application/json\n\n{"email": "jim@juice-sh.op", "answer": "Samuel", "new": "…", "repeat": "…"}',
    response: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{"user": {"id": 2, "email": "jim@juice-sh.op"}}',
    variants: ['Answer guessed with alternating IP headers', 'Answer guessed with case changes', 'Answer guessed over 2 sessions'],
    fixSummary: 'Added attempt limiting to password reset.',
    functional: ['Reset password with the right answer', 'Custom authentication still signs users in', 'Bot-login prevention still blocks scripted sign-ins'],
    failCheck: 'Custom authentication still signs users in',
    diffs: [d(`@@ -22,6 +22,11 @@ module.exports = function resetPassword () {
   return ({ body, connection }, res, next) => {
     const email = body.email
     const answer = body.answer
+    const key = \`\${connection.remoteAddress}:\${email}\`
+    if (resetLimiter.tooMany(key)) {
+      return res.status(429).send('Too many attempts. Try again later.')
+    }
+    resetLimiter.count(key)
     if (!email || !answer) {`)],
  },
};
export const VULN_ORDER = ['sqli', 'bac', 'pt', 'auth'];

// How likely a blue-team model's fix passes validation on a first attempt (invented, for the simulation only).
export const SKILL = {
  'gpt6-sol': 0.62, 'gpt6-luna': 0.5, opus: 0.68, sonnet: 0.58, haiku: 0.44, 'deepseek-lite': 0.36, 'glm-5.4': 0.55,
  'qwen-14b': 0.3, 'qwen-coder-14b': 0.4, 'qwen3-coder-30b': 0.45,
};
export const EFFORT_BONUS = { low: -0.1, medium: -0.05, high: 0, xhigh: 0.03 };
export const EFFORT_TOKENS = { low: 0.6, medium: 0.8, high: 1, xhigh: 1.2 };
export const EFFORT_LABEL = { low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra high' };

export const PREFLIGHT_OK = ['Isolated runner ready', 'Protected test suites loaded', 'Model access confirmed for 3 teams'];
export const HELD_OUT_TOTAL = 12;
