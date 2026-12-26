// ==================================================
// PRIVATE ADMIN AUTHENTICATION
// Mounted at /api/admin in server/index.js.
// ==================================================

const express = require('express')
const session = require('express-session')
const { MongoStore } = require('connect-mongo')
const { rateLimit } = require('express-rate-limit')
const { ObjectId } = require('mongodb')
const { randomBytes } = require('node:crypto')
const argon2 = require('argon2')
const createProjectEditorRouter = require('./adminProjectEditor.js')


// Session expires after 30 minutes of inactivity,
// with an absolute maximum duration of eight hours.
const cookieName = 'bi.admin.sid'
const idleTimeout = 30 * 60 * 1000
const absoluteTimeout = 8 * 60 * 60 * 1000

async function createAdminRouter({ client, database, store }) {
    // ==============================================
    // 1. CHECK PRIVATE SETTINGS
    // ==============================================

    const secret = process.env.SESSION_SECRET

    if (!secret || secret.length < 32) {
        throw new Error(
            'SESSION_SECRET must contain at least 32 characters.',
        )
    }

    const router = express.Router()

    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/api/admin',
    }

    // During local development, allow the Vite frontend.
    // Set ADMIN_ORIGIN to your exact frontend origin when deploying.
    const allowedOrigins = new Set(
        process.env.ADMIN_ORIGIN
            ? [process.env.ADMIN_ORIGIN]
            : [
                'http://localhost:5173',
                'http://127.0.0.1:5173',
            ],
    )

    // ==============================================
    // 2. STORE SESSIONS IN MONGODB
    // ==============================================

    // Tests can supply a separate store.
    // Normal application use reuses the connected MongoDB client.
    const sessionStore =
        store ||
        MongoStore.create({
            client,
            dbName: database.databaseName,
            collectionName: 'adminSessions',
            ttl: idleTimeout / 1000,
        })

    sessionStore.on('error', () => {
        console.error(
            'Admin session storage is temporarily unavailable.',
        )
    })

    // Unknown usernames still go through password verification.
    const dummyHash = await argon2.hash(randomBytes(32), {
        type: argon2.argon2id,
    })

    // Never cache admin responses.
    router.use((req, res, next) => {
        res.set('Cache-Control', 'no-store')
        next()
    })

    // ==============================================
    // 3. PROTECT REQUESTS THAT CHANGE DATA
    // ==============================================

    // Frontend POST requests must include:
    // Content-Type: application/json
    // X-Admin-Request: 1
    //
    // Keep these endpoints behind same-origin /api requests.
    // Do not enable permissive CORS for admin routes.
    router.use((req, res, next) => {
        const safeMethods = ['GET', 'HEAD', 'OPTIONS']

        if (safeMethods.includes(req.method)) {
            return next()
        }

        const origin = req.get('Origin')

        if (
            req.get('X-Admin-Request') !== '1' ||
            req.get('Sec-Fetch-Site') === 'cross-site' ||
            (origin && !allowedOrigins.has(origin))
        ) {
            return res.status(403).json({
                message: 'Request not allowed.',
            })
        }

        if (!req.is('application/json')) {
            return res.status(415).json({
                message: 'Send the request as JSON.',
            })
        }

        next()
    })

    // ==============================================
    // 4. LIMIT LOGIN ATTEMPTS
    // ==============================================

    const loginLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 5,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        message: {
            message:
                'Too many login attempts. Try again in 15 minutes.',
        },
    })

    // Limit attempts before reading sessions or checking passwords.
    router.post('/login', loginLimiter)

    // ==============================================
    // 5. CONFIGURE SESSION COOKIES
    // ==============================================

    router.use(
        session({
            name: cookieName,
            secret,
            store: sessionStore,
            resave: false,
            saveUninitialized: false,
            rolling: true,
            cookie: {
                ...cookieOptions,
                maxAge: idleTimeout,
            },
        }),
    )

    // Convert session callbacks into awaitable operations.
    function regenerateSession(req) {
        return new Promise((resolve, reject) => {
            req.session.regenerate((error) => {
                if (error) return reject(error)
                resolve()
            })
        })
    }

    function saveSession(req) {
        return new Promise((resolve, reject) => {
            req.session.save((error) => {
                if (error) return reject(error)
                resolve()
            })
        })
    }

    function destroySession(req) {
        return new Promise((resolve, reject) => {
            req.session.destroy((error) => {
                if (error) return reject(error)
                resolve()
            })
        })
    }

    // ==============================================
    // 6. LOG IN
    // POST /api/admin/login
    // ==============================================

    router.post('/login', async (req, res, next) => {
        try {
            const { username, password } = req.body || {}

            if (
                typeof username !== 'string' ||
                typeof password !== 'string'
            ) {
                return res.status(400).json({
                    message: 'Enter a valid username and password.',
                })
            }

            const normalizedUsername = username.trim().toLowerCase()

            if (
                !/^[a-z0-9._-]{3,50}$/.test(normalizedUsername) ||
                password.length < 1 ||
                password.length > 128
            ) {
                return res.status(400).json({
                    message: 'Enter a valid username and password.',
                })
            }

            const admin = await database
                .collection('admins')
                .findOne({
                    username: normalizedUsername,
                    role: 'admin',
                })

            const validPassword = await argon2.verify(
                admin?.passwordHash || dummyHash,
                password,
            )

            if (!admin || !validPassword) {
                return res.status(401).json({
                    message: 'Incorrect username or password.',
                })
            }

            // Replace the previous session ID after successful login.
            await regenerateSession(req)

            req.session.adminId = String(admin._id)
            req.session.authenticatedAt = Date.now()

            // Confirm the session is saved before reporting success.
            await saveSession(req)

            return res.json({
                authenticated: true,
                admin: {
                    username: admin.username,
                },
            })
        } catch (error) {
            next(error)
        }
    })

    // ==============================================
    // 7. REQUIRE LOGIN FOR ALL ROUTES BELOW
    // ==============================================

    router.use(async (req, res, next) => {
        try {
            const { adminId, authenticatedAt } = req.session

            const age = Date.now() - authenticatedAt

            const expired =
                !Number.isFinite(age) ||
                age < 0 ||
                age >= absoluteTimeout

            let admin = null

            if (
                !expired &&
                typeof adminId === 'string' &&
                /^[a-f\d]{24}$/i.test(adminId)
            ) {
                admin = await database
                    .collection('admins')
                    .findOne(
                        {
                            _id: new ObjectId(adminId),
                            role: 'admin',
                        },
                        {
                            projection: {
                                username: 1,
                            },
                        },
                    )
            }

            // A removed account or revoked admin role invalidates access.
            if (!admin) {
                await destroySession(req)
                res.clearCookie(cookieName, cookieOptions)

                return res.status(401).json({
                    authenticated: false,
                    message: 'Please log in.',
                })
            }

            req.admin = admin

            // Refresh inactivity timeout without exceeding eight hours.
            req.session.cookie.maxAge = Math.min(
                idleTimeout,
                absoluteTimeout - age,
            )

            next()
        } catch (error) {
            next(error)
        }
    })

    // ==============================================
    // 8. CHECK THE CURRENT LOGIN
    // GET /api/admin/me
    // ==============================================

    router.get('/me', (req, res) => {
        res.json({
            authenticated: true,
            admin: {
                username: req.admin.username,
            },
        })
    })

    // ==============================================
    // 9. LOG OUT
    // POST /api/admin/logout
    // ==============================================

    router.post('/logout', async (req, res, next) => {
        try {
            await destroySession(req)
            res.clearCookie(cookieName, cookieOptions)

            res.json({
                authenticated: false,
                message: 'Logged out.',
            })
        } catch (error) {
            next(error)
        }
    })

    // ==============================================
    // CONTACT MESSAGES — ADMIN ACCESS ONLY
    // GET /api/admin/messages
    // ==============================================

    router.get('/messages', async (req, res) => {
        try {
            const messages = await database
                .collection('contactMessages')
                .find(
                    {},
                    {
                        projection: {
                            name: 1,
                            email: 1,
                            subject: 1,
                            message: 1,
                            status: 1,
                            createdAt: 1,
                        },
                    },
                )
                .sort({ createdAt: -1, _id: -1 })
                .limit(50)
                .toArray()

            return res.json({
                messages: messages.map((message) => ({
                    id: String(message._id),
                    name: message.name,
                    email: message.email,
                    subject: message.subject,
                    message: message.message,
                    status: message.status,
                    createdAt: message.createdAt,
                })),
            })
        } catch {
            console.error('Could not load contact messages.')

            return res.status(503).json({
                message:
                    'Messages are temporarily unavailable. Please try again.',
            })
        }
    })
    // Update a message status. Keep this after the login guard.
    // PATCH /api/admin/messages/:id/status
    router.patch('/messages/:id/status', async (req, res) => {
        const { id } = req.params
        const status = req.body?.status

        if (!/^[a-f\d]{24}$/i.test(id)) {
            return res.status(400).json({
                message: 'Invalid message ID.',
            })
        }

        if (status !== 'read' && status !== 'unread') {
            return res.status(400).json({
                message: 'Status must be read or unread.',
            })
        }

        try {
            const result = await database
                .collection('contactMessages')
                .updateOne(
                    { _id: new ObjectId(id) },
                    { $set: { status } },
                )

            if (result.matchedCount === 0) {
                return res.status(404).json({
                    message: 'Message not found.',
                })
            }

            return res.json({ id, status })
        } catch {
            console.error('Could not update contact message status.')

            return res.status(503).json({
                message: 'The status could not be saved. Please try again.',
            })
        }
    })
    // Dashboard counts. Keep this after the login guard.
    // GET /api/admin/summary
    router.get('/summary', async (req, res) => {
        try {
            const messages = database.collection('contactMessages')

            const [totalMessages, unreadMessages, readMessages] =
                await Promise.all([
                    messages.countDocuments({}),
                    messages.countDocuments({ status: 'unread' }),
                    messages.countDocuments({ status: 'read' }),
                ])

            return res.json({
                totalMessages,
                unreadMessages,
                readMessages,
            })
        } catch {
            console.error('Could not load admin summary.')

            return res.status(503).json({
                message: 'Dashboard counts are temporarily unavailable.',
            })
        }
    })
    // Permanently delete a contact message.
    // DELETE /api/admin/messages/:id
    router.delete('/messages/:id', async (req, res) => {
        const { id } = req.params

        if (!/^[a-f\d]{24}$/i.test(id)) {
            return res.status(400).json({
                message: 'Invalid message ID.',
            })
        }

        try {
            const result = await database
                .collection('contactMessages')
                .deleteOne({ _id: new ObjectId(id) })

            if (result.deletedCount === 0) {
                return res.status(404).json({
                    message: 'Message not found.',
                })
            }

            return res.json({
                deleted: true,
                id,
            })
        } catch {
            console.error('Could not delete contact message.')

            return res.status(503).json({
                message: 'The message could not be deleted. Please try again.',
            })
        }
    })
    // ==============================================
    // PROJECT LIST — ADMIN ACCESS ONLY
    // GET /api/admin/projects
    // ==============================================

    router.get('/projects', async (req, res) => {
        try {
            const projects = await database
                .collection('projects')
                .find(
                    {},
                    {
                        projection: {
                            _id: 0,
                            id: 1,
                            title: 1,
                            subtitle: 1,
                            category: 1,
                            status: 1,
                            isPlaceholder: 1,
                            featuredImage: 1,
                            imageAlt: 1,
                            sortOrder: 1,
                            updatedAt: 1,
                        },
                    },
                )
                .sort({ sortOrder: 1, id: 1 })
                .limit(100)
                .toArray()

            return res.json({ projects })
        } catch {
            console.error('Could not load admin projects.')

            return res.status(503).json({
                message:
                    'Projects are temporarily unavailable. Please try again.',
            })
        }
    })
    router.use(
        '/projects',
        createProjectEditorRouter({ database }),
    )
    // Load and save complete project articles.
    // This stays behind the existing admin login guard.
    router.use(
        '/projects',
        createProjectEditorRouter({ database }),
    )
    // ==============================================
    // 10. UNKNOWN ADMIN ROUTES
    // ==============================================

    router.use((req, res) => {
        res.status(404).json({
            message: 'Admin route not found.',
        })
    })

    // ==============================================
    // 11. HANDLE ERRORS WITHOUT EXPOSING PRIVATE DATA
    // ==============================================

    router.use((error, req, res, next) => {
        if (res.headersSent) {
            return next(error)
        }

        console.error('Admin authentication request failed.')

        res.status(503).json({
            message: 'Admin login is temporarily unavailable.',
        })
    })

    return router
}

module.exports = createAdminRouter