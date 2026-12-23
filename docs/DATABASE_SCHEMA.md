# Database Schema — Car Rental Platform (MongoDB)

Database: `car-rental-platform-db` (configurable via `MONGODB_DB_NAME`)

## Collections

### 1. `cars` (configurable via `CARS_COLLECTION_NAME`)

| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | `ObjectId` | Primary key |
| `ownerId` | `string` | Better Auth user ID of the owner |
| `ownerEmail` | `string` | Indexed (`cars_ownerEmail_createdAt`) |
| `name` | `string` | Required display title |
| `brand` | `string` | Required vehicle make (e.g., Toyota) |
| `model` | `string` | Required vehicle model (e.g., Corolla) |
| `year` | `number` | Integer `1980`..`currentYear + 1` |
| `category` | `string` | `Sedan`, `SUV`, `Hatchback`, `Coupe`, `Luxury`, `Convertible`, `Van / MPV`, `Pickup / Truck`, `Electric / Hybrid` |
| `registrationNumber` | `string` | Uppercase, unique sparse index (`unique_registration_number`) |
| `transmission` | `string` | `Automatic`, `Manual` |
| `fuelType` | `string` | `Petrol`, `Diesel`, `Hybrid`, `Electric`, `CNG` |
| `seats` | `number` | Integer `1`..`60` |
| `doors` | `number` | Integer `1`..`8` (default `4`) |
| `mileage` | `number` | Non-negative number (default `0`) |
| `color` | `string` | Optional color |
| `condition` | `string` | `New`, `Like New`, `Good`, `Fair`, `Used` |
| `description` | `string` | Vehicle description |
| `location` | `string` | Required pickup city/branch |
| `rentalPrice` | `number` | Positive number |
| `rentalType` | `string` | `Daily`, `Weekly`, `Monthly` |
| `carImage` | `string` | Primary image URL |
| `gallery` | `string[]` | Additional image URLs |
| `rentalTermsAndConditions` | `string` | Rental rules |
| `ownerInformation` | `object` | `{ name, email, phone, address }` |
| `status` | `string` | `Pending` (default) \| `Approved` \| `Rejected` |
| `createdAt`, `updatedAt` | `Date` | Timestamps |

### 2. `bookings`

| Field | Type | Notes |
|---|---|---|
| `_id` | `ObjectId` | Primary key |
| `carId` | `ObjectId` | Reference to `cars._id` |
| `carName`, `brand`, `model`, `registrationNumber` | `string` | Snapshot fields |
| `ownerEmail` | `string` | Car owner's email |
| `userId`, `userEmail` | `string` | Customer identity |
| `pickupDate`, `returnDate` | `string` | Strict `YYYY-MM-DD` UTC dates |
| `rentalDays`, `rentalDuration` | `number` | Days and billing units |
| `rentalType` | `string` | `Daily`, `Weekly`, `Monthly` |
| `totalPay` | `number` | Server-computed total |
| `contactNumber`, `pickupLocation`, `notes` | `string` | Customer booking details |
| `bookingStatus` | `string` | `Pending` \| `Confirmed` \| `Active` \| `Completed` \| `Cancelled` |
| `paymentStatus` | `string` | `Pending` \| `Paid` \| `Failed` |
| `stripeSessionId` | `string` | Stripe Checkout Session ID |
| `paidAt`, `createdAt`, `updatedAt` | `Date` | Timestamps |

### 3. `payments`

| Field | Type | Notes |
|---|---|---|
| `_id` | `ObjectId` | Primary key |
| `bookingId` | `ObjectId` | Reference to `bookings._id` |
| `carId` | `ObjectId` | Reference to `cars._id` |
| `userEmail` | `string` | Customer email |
| `stripeSessionId` | `string` | Unique sparse index (`unique_stripe_session`) |
| `transactionId` | `string` | Stripe PaymentIntent ID |
| `amount` | `number` | Paid amount |
| `currency` | `string` | `"bdt"` |
| `paymentStatus` | `string` | `"Paid"` |
| `createdAt` | `Date` | Timestamp |

### 4. `favorites`, `user`, `account`
- `favorites`: `{ _id, carId, userId, userEmail, carName, brand, model, category, carImage, createdAt }`
- `user` & `account`: Managed by Better Auth MongoDB adapter; shared between frontend and backend.
