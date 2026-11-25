# Dream Finance System - Rameswaram Micro-Finance Web Application

A modern, responsive, front-end web application built for **Dream Finance Micro-Credit Co.**, operating in the remote island and coastal areas of **Rameswaram, Tamil Nadu**.

This application directly implements all requirements specified in the project documentation:
- **Cycle A (₹10,500)** and **Cycle B (₹25,000)** loan support.
- **Client Portal**: Real-time loan dashboard, weekly EMI repayment schedules, exact outstanding principal and interest splits, advance collection reminder banners, WhatsApp payment acknowledgements, and official printable repayment receipts.
- **Collection Agent Field Portal**: Mobile-first field screen, assigned sector filters, physical cash denomination calculator (₹500, ₹200, ₹100, ₹50, ₹20, ₹10, coins) or UPI reference recording, mandatory agent acknowledgement, non-payment recording with follow-up dates, 3-step loan request wizard (Primary Checklist + Online Centralized KYC + In-Person Physical Visit), and active client reporting.
- **Administrator Portal**: Executive KPI dashboard, loan request approval & disbursement queue, agent management with deactivation preserving historical audit logs, sector management, loan cycle management, weekly and monthly financial collection reports (by cycle), and an immutable financial audit log.
- **Bilingual Regional Usability**: Quick toggle between **English** and **தமிழ் (Tamil)**.

---

## Quick Start

### Option 1: Run with Built-in Preview Server
In your terminal, run:
```bash
npm start
```
Then open your browser at:
**[http://localhost:3000](http://localhost:3000)**

### Option 2: Run with Python
```bash
python -m http.server 3000
```
Then open:
**[http://localhost:3000](http://localhost:3000)**

### Option 3: Direct Browser File
You can also directly double-click or open [index.html](file:///K:/Dream%20Finance/index.html) in Chrome, Edge, Safari, or Firefox without any server required.

---

## User Roles & Personas

Switch between personas in 1-click using the top navigation pill:

1. **Client Portal (Borrower)**
   - Test Client: **Meenakshi Sundaram** (Pamban Fishing Village, Cycle A active loan, Week 11 paid).
   - Features: View outstanding balance (Principal ₹4,725 | Interest ₹450), inspect 20-week schedule, view/print official payment slips, test WhatsApp notification trigger, view closed loan history with clearance certificate (NOC).

2. **Collection Agent Field Portal**
   - Test Agent: **Senthil Kumar** (Assigned sectors: Pamban & Thangachimadam).
   - Features: Filter collection visits by sector, record payments using physical currency denomination counters or UPI reference IDs, mandatory agent acknowledgement, record client non-payment with follow-up rescheduling, submit new loan requests using the 3-step verification wizard.

3. **Administrator Portal**
   - Management Center: Review loan requests, approve & record disbursement details with automated schedule creation, add/deactivate agents, add new sectors, create custom loan cycles, generate weekly/monthly cycle-wise financial reports, and inspect the immutable audit log.

---

## Project Structure

```
K:\Dream Finance\
├── index.html                  # Main responsive web application container
├── server.js                   # Static preview server
├── package.json                # Project dependencies and npm start script
├── README.md                   # Application documentation
├── css/
│   └── styles.css              # Custom styling, animations, and print optimization
└── js/
    ├── data.js                 # Initial seed data for Rameswaram sectors, cycles, and clients
    ├── state.js                # Central state manager, business rules & financial calculations
    ├── app.js                  # Application controller & role switcher
    └── components/
        ├── clientPortal.js     # Client dashboard, schedule, and reminder components
        ├── agentPortal.js      # Agent field collection, denomination calculator & 3-step wizard
        ├── adminPortal.js      # Executive KPIs, approval queue, reports & audit log
        └── receiptModal.js     # Official printable repayment receipt & loan closure certificate
```
