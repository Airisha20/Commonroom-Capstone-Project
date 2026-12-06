# Commonroom: Social Media & Community Platform

Full-stack capstone (Project 6). Users post text and images, follow each other, join topic-based rooms (communities), like, comment, reply, save posts, get notifications, and report content. Moderators review reports and remove content or suspend accounts.

## Tech stack
| Layer | Tech |
|---|---|
| Frontend | React 18 (Vite), React Router, Tailwind CSS v4, Axios, lucide-react |
| Backend | Node.js, Express, Multer (uploads), Sharp (image sanitization), Helmet, CORS, rate limiting |
| Database | MongoDB + Mongoose |
| Auth | JWT access token, bcrypt hashing (`bcryptjs`), role-based authorization |

## Features
- **Auth & profile:** register, login, logout, change password, profile photo, bio, interests, protected routes
- **Posts:** text and image posts (2 MB, JPG/PNG/WEBP/GIF; decoded, resized and re-encoded), edit/delete with owner checks, post detail page
- **Feed & discovery:** Following and Latest feeds, user profile feed, load-more pagination, search people and posts
- **Interactions:** like/unlike, threaded comments and replies, save/bookmark, copy-link share, counts computed from the DB
- **Follow system:** follow/unfollow, followers and following lists
- **Rooms:** create/join/leave, description, rules, room feed, member list, post inside a room
- **Notifications:** likes, comments/replies, follows, room posts; unread badge; mark read/unread, mark all read
- **Moderation:** report posts/users, moderator dashboard (remove post, suspend user, dismiss), blocked-word and spam checks, user management, platform stats
- **UX:** responsive (sidebar on desktop, bottom nav on mobile), loading/empty/error states, toasts, confirmation before every delete

## Roles
`user`, `moderator` (reports, content removal, suspend normal users), `admin` (everything, plus role changes). All checks are enforced in backend middleware (`protect`, `requireRole`) and ownership checks, not only in the UI.

## Setup
Prerequisites: Node 20.19+ (or 22.12+) and MongoDB running locally or a MongoDB Atlas URI.

```bash
# 1. API
cd server
cp .env.example .env        # then edit MONGO_URI and JWT_SECRET
npm install
npm test                    # upload validation and image processing tests
npm run seed                # demo data + accounts (wipes the DB!)
npm run dev                 # http://localhost:5000

# 2. Client (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173 (proxies /api and /uploads to :5000)
```

### Environment variables
**server/.env**: `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `BLOCKED_WORDS`
**client/.env** (production only): `VITE_API_URL`, `VITE_ASSET_URL`

## Demo accounts (password for all: `Demo@1234`)
| Role | Login |
|---|---|
| Admin | admin@commonroom.dev |
| Moderator | maya@commonroom.dev |
| User | asha@commonroom.dev, dev@commonroom.dev, mira@commonroom.dev, leo@commonroom.dev |

## Database models
`User` (name, username, email, passwordHash, role, status, bio, interests, avatarUrl) · `Post` (author, text, mediaUrl, community, edited) · `Comment` (post, author, body, parentComment) · `Like` (user, post; unique pair) · `Bookmark` (user, post; unique pair) · `Follow` (follower, following; unique pair) · `Community` (name, slug, description, rules, color, owner) · `CommunityMember` (community, user, role; unique pair) · `Notification` (recipient, actor, type, post, community, readAt) · `Report` (reporter, targetType, targetId, reason, status, resolvedBy, resolution)

Duplicate likes, follows, bookmarks and memberships are blocked by unique indexes, not just code checks.

## API endpoints
All routes are under `/api`. 🔒 = JWT required, 🛡 = moderator/admin.

| Method | Route | Purpose |
|---|---|---|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Log in (email or username) |
| GET 🔒 | `/auth/me` | Current user |
| PUT 🔒 | `/auth/password` | Change password |
| GET 🔒 | `/users/search?q=` | Search people |
| GET 🔒 | `/users/:username` | Profile + stats |
| PUT 🔒 | `/users/me` | Update profile (multipart, avatar) |
| GET 🔒 | `/users/:username/posts` | Profile feed |
| GET 🔒 | `/users/:username/followers`, `/following` | Lists |
| POST / DELETE 🔒 | `/users/:username/follow` | Follow / unfollow |
| GET 🔒 | `/posts?scope=following&community=&q=&page=` | Feed and search |
| GET 🔒 | `/posts/saved` | Saved posts |
| POST 🔒 | `/posts` | Create post (multipart, image) |
| GET / PUT / DELETE 🔒 | `/posts/:id` | Read / edit (owner) / delete (owner or staff) |
| POST / DELETE 🔒 | `/posts/:id/like` | Like / unlike |
| POST / DELETE 🔒 | `/posts/:id/bookmark` | Save / unsave |
| GET / POST 🔒 | `/posts/:id/comments` | List / add comment or reply |
| DELETE 🔒 | `/comments/:id` | Delete (author or staff) |
| GET | `/communities?q=&mine=1` | List rooms |
| POST 🔒 | `/communities` | Create room |
| GET | `/communities/:slug` | Room details |
| PUT / DELETE 🔒 | `/communities/:slug` | Edit / delete (owner; admin can delete) |
| POST / DELETE 🔒 | `/communities/:slug/join` | Join / leave |
| GET 🔒 | `/communities/:slug/members` | Member list |
| GET 🔒 | `/notifications`, `/notifications/unread-count` | List, badge count |
| PATCH 🔒 | `/notifications/read-all`, `/:id/read`, `/:id/unread` | Mark read/unread |
| POST 🔒 | `/reports` | Report a post or user |
| GET 🛡 | `/admin/stats`, `/admin/reports`, `/admin/users` | Moderation data |
| PATCH 🛡 | `/admin/reports/:id` | remove_content, suspend_user, dismiss |
| PATCH 🛡 | `/admin/users/:id` | Suspend/reactivate; role change is admin-only |

## Deployment
- **Database:** MongoDB Atlas, copy the connection string into `MONGO_URI`.
- **API:** Render/Railway, root `server/`, use Node 20.19+ (or 22.12+), start `npm start`, set the server env vars. Uploaded images are stored on local disk, which is wiped on redeploy on most free hosts; for production, move uploads to Cloudinary or S3.
- **Client:** Vercel/Netlify, root `client/`, build `npm run build`, output `dist`. Set `VITE_API_URL=https://<api>/api` and `VITE_ASSET_URL=https://<api>`. `vercel.json` handles deep links.
- Set the API's `CLIENT_URL` to the deployed client URL (CORS).

## Folder structure
```
server/  config/ controllers/ middleware/ models/ routes/ utils/ uploads/ server.js
client/  src/{components,pages,context,hooks,services,utils}
```

## Credits
Icons: lucide-react. Fonts: Bricolage Grotesque and Public Sans (Google Fonts). All other code written for this project.
