# Migration Guide & Frontend Synchronization

## 1. Database & Collection Migration Strategy

The legacy platform used database `equipment-rental-platform-db` and collection `equipments`. The refactored backend defaults to:
- Database: `car-rental-platform-db` (override via `MONGODB_DB_NAME`)
- Collection: `cars` (override via `CARS_COLLECTION_NAME`)

### Safe Production Migration Steps (Idempotent, Zero Data Loss)

1. **Backup First:**
   ```bash
   mongodump --uri="$MONGODB_DATABASE_URL" --out=./backup-$(date +%Y%m%d)
   ```
2. **Coordinate Database Name:**
   - Ensure both the **Next.js frontend** (`src/lib/auth.ts`) and **Express backend** (`MONGODB_DB_NAME`) point to the **same** MongoDB database.
   - If keeping the existing database temporarily during rollout, set `MONGODB_DB_NAME=equipment-rental-platform-db` on the backend until the frontend is updated.
3. **Copy & Transform `equipments` → `cars` (Do NOT drop `equipments`):**
   Run a one-time idempotent migration script in `mongosh` that preserves `_id` (`ObjectId` references in `bookings` and `favorites` remain intact):
   ```javascript
   db.equipments.find().forEach((doc) => {
     db.cars.updateOne(
       { _id: doc._id },
       {
         $setOnInsert: {
           _id: doc._id,
           ownerId: doc.ownerId || "",
           ownerEmail: doc.creatorEmail || doc.ownerInformation?.email || "",
           name: doc.equipmentName || "Unnamed Vehicle",
           brand: doc.brand || "Unknown",
           model: doc.model || "Standard",
           year: doc.year || 2022,
           category: doc.category === "Vehicles" ? "Sedan" : (doc.category || "Sedan"),
           registrationNumber: doc.registrationNumber || `LEGACY-${doc._id.toString().slice(-6).toUpperCase()}`,
           transmission: doc.transmission || "Automatic",
           fuelType: doc.fuelType || "Petrol",
           seats: doc.seats || 4,
           doors: doc.doors || 4,
           mileage: doc.mileage || 0,
           color: doc.color || "",
           condition: doc.equipmentCondition || "Good",
           description: doc.description || "",
           location: doc.location || "",
           rentalPrice: doc.rentalPrice || 0,
           rentalType: doc.rentalType || "Daily",
           carImage: Array.isArray(doc.equipmentImage) ? doc.equipmentImage[0] : (doc.equipmentImage || ""),
           gallery: Array.isArray(doc.equipmentImage) ? doc.equipmentImage : [],
           rentalTermsAndConditions: doc.rentalTermsAndConditions || "",
           ownerInformation: doc.ownerInformation || {},
           status: doc.status || "Pending",
           createdAt: doc.createdAt || new Date(),
           updatedAt: new Date()
         }
       },
       { upsert: true }
     );
   });
   ```
4. **Rollback:** Keep `equipments` intact. If rollback is needed, set `CARS_COLLECTION_NAME=equipments` or restore from `mongodump`.

---

## 2. Breaking API Endpoint Changes (For Frontend Phase 03)

The frontend currently calls legacy paths. Update `equipment-rental-platform-sell/src/lib/action/**` as follows:

| Legacy Endpoint | New Endpoint | Notes |
|---|---|---|
| `GET /home-data` | `GET /api/home-data` | Returns `featuredCars`, `recentCars`, `stats.totalCars` |
| `GET /equipments` | `GET /api/cars` | Supports `transmission`, `fuelType`, `seats` filters |
| `GET /equipments/:id` | `GET /api/cars/:carId` | Field names updated to `name`, `carImage`, etc. |
| `GET /equipments/all-equipments` | `GET /api/admin/cars` | Admin all-cars endpoint |
| `GET /equipments/my-equipment/:id` | `GET /api/owner/cars/:carId` | Owner car detail |
| `POST /add-equipment` | `POST /api/cars` | Requires car fields (`brand`, `model`, `year`, `registrationNumber`, `transmission`, `fuelType`, `seats`) |
| `GET /my-equipments` | `GET /api/cars/my-cars` or `GET /api/owner/cars` | Owner's cars |
| `PATCH /owner-action/update/:id` | `PATCH /api/cars/:carId` or `PATCH /api/owner/cars/:carId` | Owner update |
| `DELETE /owner-action/delete/:id` | `DELETE /api/cars/:carId` or `DELETE /api/owner/cars/:carId` | Owner delete |
| `PATCH /update-equipment-status/:id` | `PATCH /api/cars/:carId/status` or `PATCH /api/admin/cars/:carId/status` | Admin status moderation |
| `PATCH /admin-action/update/:id` | `PATCH /api/admin/cars/:carId` | Admin edit |
| `DELETE /admin-action/delete/:id` | `DELETE /api/admin/cars/:carId` | Admin delete |
| `POST /payments/stripe` | `POST /api/payments/stripe` | Payload: `{ carId, pickupDate, returnDate, contactNumber, pickupLocation, notes }` |
| `POST /payments/webhook` | `POST /api/payments/webhook` | Update Stripe Dashboard webhook URL |
| `GET /my-rentals` | `GET /api/bookings/my-bookings` | Customer bookings |
| `GET /my-rentals/:id` | `GET /api/bookings/:bookingId` | Single booking |
| `GET /owner-rentals` | `GET /api/bookings/owner-bookings` or `GET /api/owner/bookings` | Owner bookings |
| `GET /all-rentals` | `GET /api/admin/bookings` | Admin all bookings |
| `POST/GET/DELETE /favorites` | `POST/GET/DELETE /api/favorites` | Body uses `carId` instead of `equipmentId` |
| `PATCH /update-user-role/:id` | `PATCH /api/users/:userId/role` | Admin role update |
| `GET /users`, `/users/profile`, `/users/change-password` | `GET /api/users`, `/api/users/profile`, `/api/users/change-password` | Added `/api` prefix |
| `GET /analytics/dashboard-stats` | `GET /api/analytics/dashboard-stats` | Added `/api` prefix; `totalCars`, `approvedCars`, `pendingCars` |
