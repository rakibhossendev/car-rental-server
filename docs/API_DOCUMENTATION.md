# API Documentation — Car Rental Platform

All JSON responses follow the standard envelope:

```json
{
  "success": true,
  "message": "Descriptive message",
  "data": {},
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 42,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

## Public & Home Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/` | Public | Health check |
| `GET` | `/api/home-data` | Public | Featured cars (6), recent cars (4), categories, platform stats |

## Cars Endpoints (`/api/cars`)

| Method | Endpoint | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/cars` | Public | Paginated approved cars (`search`, `category`, `transmission`, `fuelType`, `seats`, `rentalType`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`) |
| `GET` | `/api/cars/:carId/availability` | Public | Check date-range availability (`pickupDate`, `returnDate`) & estimated total |
| `GET` | `/api/cars/my-cars` | `owner` | Owner's cars with search, status filter, pagination |
| `POST` | `/api/cars` | `owner` | Create a new car listing (status forced to `Pending`) |
| `GET` | `/api/cars/:carId` | `customer`, `admin` | Get car details (non-admins only see `Approved` cars) |
| `PATCH` | `/api/cars/:carId` | `owner` | Update own car (re-sets `Approved` car to `Pending`) |
| `DELETE` | `/api/cars/:carId` | `owner` | Delete own car |
| `PATCH` | `/api/cars/:carId/status` | `admin` | Approve/Reject/Pending car status |

## Bookings Endpoints (`/api/bookings`)

| Method | Endpoint | Auth / Role | Description |
|---|---|---|---|
| `POST` | `/api/bookings` | `customer` | Create a `Pending` booking with date-conflict validation |
| `GET` | `/api/bookings/my-bookings` | `customer` | Customer's bookings (`search`, `bookingStatus`, `paymentStatus`, pagination) |
| `GET` | `/api/bookings/owner-bookings` | `owner` | Bookings for owner's cars |
| `GET` | `/api/bookings/:bookingId` | `customer`, `owner`, `admin` | Single booking (ownership enforced) |
| `PATCH` | `/api/bookings/:bookingId/status` | `customer`, `owner`, `admin` | Update booking status (`Confirmed`, `Active`, `Completed`, `Cancelled`) |

## Payments Endpoints (`/api/payments`)

| Method | Endpoint | Auth / Role | Description |
|---|---|---|---|
| `POST` | `/api/payments/stripe` | `customer` | Create `Pending` booking + Stripe Checkout Session |
| `POST` | `/api/payments/webhook` | Stripe Signature | Verified raw-body webhook; confirms booking & records payment in MongoDB transaction |

## Users & Auth Endpoints (`/api/users`)

| Method | Endpoint | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/users/me` | Any logged-in | Verify JWT and return current user claims |
| `GET` | `/api/users` | `admin` | Paginated user list (safe projection) |
| `GET` | `/api/users/profile` | `customer`, `owner`, `admin` | Get own profile |
| `PATCH` | `/api/users/profile` | `customer`, `owner`, `admin` | Update own profile (`name`, `image`, `phoneNumber`, `address`) |
| `POST` | `/api/users/change-password` | `customer`, `owner`, `admin` | Change credential password using Better Auth crypto |
| `PATCH` | `/api/users/:userId/role` | `admin` | Update user role (protects last admin from demotion) |

## Favorites Endpoints (`/api/favorites`)

| Method | Endpoint | Auth / Role | Description |
|---|---|---|---|
| `POST` | `/api/favorites` | `customer` | Add approved car (`{ carId }`) to favorites |
| `GET` | `/api/favorites` | `customer` | Paginated customer favorites |
| `DELETE` | `/api/favorites/:id` | `customer` | Remove favorite (ownership enforced) |

## Owner & Admin Endpoints

| Method | Endpoint | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/owner/cars` | `owner` | Owner's cars |
| `GET` | `/api/owner/cars/:carId` | `owner` | Owner's car details |
| `PATCH` | `/api/owner/cars/:carId` | `owner` | Update own car |
| `DELETE` | `/api/owner/cars/:carId` | `owner` | Delete own car |
| `GET` | `/api/owner/bookings` | `owner` | Bookings for owner's cars |
| `GET` | `/api/admin/users` | `admin` | All users |
| `GET` | `/api/admin/cars` | `admin` | All cars regardless of status |
| `PATCH` | `/api/admin/cars/:carId/status` | `admin` | Moderate car status |
| `PATCH` | `/api/admin/cars/:carId` | `admin` | Edit car details |
| `DELETE` | `/api/admin/cars/:carId` | `admin` | Delete car |
| `GET` | `/api/admin/bookings` | `admin` | All bookings with customer & owner info |
| `GET` | `/api/admin/payments` | `admin` | All payment records |
| `GET` | `/api/analytics/dashboard-stats` | Any logged-in | Role-specific overview stats and chart series |
