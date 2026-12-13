# ParkToll — Parking Lot & Toll Plaza Pricing System

A full-stack **Object-Oriented Programming (OOP)** reference system demonstrating clean Java architectural design paired with a modern, dark-mode-ready interactive dashboard and real-time **OOP Inspector**.

---

## 1. Java OOP Architecture & Class Hierarchy

All Java source files live under `backend/src/main/java/com/parktoll/` and are organized into five clean packages:

```text
com.parktoll
├── Main.java                                  # Embedded multi-threaded JDK HttpServer entry point
├── models/
│   ├── Vehicle.java                           # [Abstraction] abstract class with abstract getBaseRate() & getBaseTollRate()
│   ├── VehicleType.java                       # Enum: BIKE, CAR, TRUCK, EV
│   ├── Bike.java                              # [Inheritance] extends Vehicle (+ engineCc)
│   ├── Car.java                               # [Inheritance] extends Vehicle (+ seatCount)
│   ├── Truck.java                             # [Inheritance] extends Vehicle (+ axleCount)
│   ├── EV.java                                # [Inheritance] extends Vehicle (+ batteryCapacity, requiresCharging)
│   ├── ParkingSlot.java                       # [Encapsulation] private fields + bay/EV validation rules
│   ├── Ticket.java                            # [Encapsulation] validated one-time settlement lifecycle
│   └── TransactionRecord.java                 # Immutable audit record for parking & toll ledgers
├── strategies/
│   ├── PricingStrategy.java                   # [Polymorphism] interface calculateFee(Vehicle, long, boolean)
│   ├── HourlyParkingStrategy.java             # Tiered hourly rates (100% / 85% / 70%) + ₹30.00/hr EV charging surcharge
│   ├── TollPlazaFlatStrategy.java             # Base toll + ₹50.00/extra Truck axle + 10% FASTag/RFID discount
│   └── DynamicSurgePricingStrategy.java       # Decorator/Strategy applying 1.5x peak-hour demand multiplier
├── services/
│   ├── TransactionLogger.java                 # Thread-safe in-memory repository (synchronized ArrayList)
│   ├── ParkingLot.java                        # [Composition] List<ParkingSlot> + PricingStrategy + ConcurrentHashMap<String, Ticket> + TransactionLogger
│   ├── TollBooth.java                         # [Composition] PricingStrategy + TransactionLogger + AtomicInteger counter
│   └── ParkingService.java                    # Polymorphic Vehicle factory & orchestration facade
├── exceptions/
│   ├── ParkingFullException.java              # HTTP 409 Conflict
│   ├── InvalidVehicleException.java           # HTTP 400 Bad Request
│   ├── TicketNotFoundException.java           # HTTP 404 Not Found
│   └── GlobalExceptionHandler.java            # Centralized exception-to-JSON responder
└── controllers/
    ├── ParkingTollController.java             # REST route mapping + CORS + static index.html serving
    └── JsonUtil.java                          # Zero-dependency JSON serializer/parser
```

### OOP Pillars Demonstrated

| Pillar | Implementation in Codebase |
| --- | --- |
| **Abstraction** | `abstract class Vehicle` enforces `getBaseRate()`, `getBaseTollRate()`, and `getSpecificAttributeSummary()` while hiding shared plate validation logic. |
| **Inheritance** | `Bike`, `Car`, `Truck`, and `EV` extend `Vehicle`, adding subclass-specific attributes (`engineCc`, `seatCount`, `axleCount`, `batteryCapacity`). |
| **Polymorphism (Strategy Pattern)** | `PricingStrategy` defines `calculateFee(Vehicle, long, boolean)`. `HourlyParkingStrategy`, `TollPlazaFlatStrategy`, and `DynamicSurgePricingStrategy` are swapped dynamically at runtime. |
| **Encapsulation** | `ParkingSlot` and `Ticket` keep all fields `private`, rejecting invalid license plates, duplicate occupancy, non-EV vehicles in EV charging bays, or double-settlement. |
| **Composition** | `ParkingLot` and `TollBooth` compose `List<ParkingSlot>`, `PricingStrategy`, `ConcurrentHashMap<String, Ticket>`, and `TransactionLogger` rather than inheriting from them. |
| **Exception Handling** | Custom domain exceptions (`ParkingFullException`, `InvalidVehicleException`, `TicketNotFoundException`) are intercepted by `GlobalExceptionHandler` to emit clean JSON errors. |

---

## 2. Running the Pure Java Backend (JDK 17+)

No external JARs or build tools are required because the Java backend uses the built-in `com.sun.net.httpserver.HttpServer`:

```bash
# 1. Compile all Java source files
mkdir -p backend/out
javac -d backend/out $(find backend/src/main/java -name "*.java")

# 2. Run the Java HTTP server (serves API + backend/static/index.html on port 8080)
java -cp backend/out com.parktoll.Main
```

Then open `http://localhost:8080` in your browser. You can also import `backend/pom.xml` directly into IntelliJ IDEA, VS Code, or Eclipse.

---

## 3. Running the Interactive Preview Workspace (Port 3000)

The live interactive workspace mirrors the exact Java OOP engine on Express + React + Tailwind CSS and serves all real `.java` files in the built-in **Java OOP Architecture** viewer:

```bash
npm install
npm run dev
```

---

## 4. REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/parking/state` | Returns all 12 parking slots (P-01..P-08 standard, EV-01..EV-04 charging), active tickets, and parking revenue. |
| `POST` | `/api/parking/enter` | Validates & parks a concrete `Vehicle` (`BIKE`, `CAR`, `TRUCK`, `EV`), optionally targeting a specific bay or peak-hour mode. |
| `POST` | `/api/parking/exit` | Computes itemized receipt via `PricingStrategy`, frees the `ParkingSlot`, logs a `TransactionRecord`, and returns OOP trace metadata. |
| `POST` | `/api/toll/pass` | Processes an express toll lane pass using `TollPlazaFlatStrategy` (with Truck axle surcharge + 10% FASTag discount) and optional `DynamicSurgePricingStrategy`. |
| `GET` | `/api/toll/ledger` | Returns the live express toll ledger, pass count, and cumulative revenue collected. |
| `GET` | `/api/java/sources` | Returns all `.java` source files from `backend/src/main/java/com/parktoll/` for live inspection. |
