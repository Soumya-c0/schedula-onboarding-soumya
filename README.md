# Heathcare Appointment Scheduling System
This backend project implements doctor–patient appointment workflow including authentication, booking, rescheduling, elastic scheduling and advanced session logic. Built using NestJS + PostgreSQL + TypeORM, tested thoroughly using Postman and developed through structured feature-based PRs.

# 1. Authentication & Onboarding

Features:

    -User signup via Email/Phone or Google OAuth
    -OTP / Email verification flow
    -Role selection (Doctor / Patient)
    -Doctor onboarding: specialization, experience and consultation hours
    
Key APIs:

    -POST /api/v1/auth/signin
    -POST /api/v1/doctor/profile
   
# 2. Patient Appointment System
   
Features:

    -Search doctors by specialization or availability
    -Wave + Stream scheduling support
    -Book, confirm, cancel or fetch patient appointments
    -Future-day booking enabled when configured
    -Auto-move appointment to next day if same-day slots are full
    
Key APIs:

    -GET  /api/v1/doctors?specialization=
    -POST /api/v1/select-time
    -POST /api/v1/appointments/confirm
    -GET  /api/v1/appointments/patients/:id/appointments
    -PATCH /api/v1/appointments/:id/cancel

# 3. Rescheduling System
   
Features:

    -Patient-initiated reschedule (wave/stream)
    -Doctor reschedule all appointments in a day
    -Doctor reschedule selected appointments
    -Cleanup + recreate SlotAllocation during time changes

Key APIs:

    -PATCH /api/v1/appointments/:id/reschedule
    -PATCH /api/v1/appointments/doctor/reschedule-all
    -PATCH /api/v1/appointments/doctor/reschedule-selected

# 4. Elastic Scheduling (Dynamic Sessions)

Features:

    -Create daily ElasticSlot configs for doctors
    -Expand or shrink consulting hours/capacity
    -Prevent shrinking below already allocated appointments
    -Stream shrink logic maintains appointment order
    
Key APIs:

    -POST /doctors/:id/elastic-slots
    -PATCH /doctors/:id/elastic-slots/expand
    -PATCH /doctors/:id/elastic-slots/shrink
    -PATCH /doctors/:id/elastic-slots/stream/shrink
    -GET /doctors/:id/elastic-slots?date=YYYY-MM-DD
    -POST /doctors/:id/elastic-slots/allocate

# 5. Slot Allocation Engine
   
    -Wave: slot-time based booking
    -Stream: continuous timeslot assignment
    -Reallocation logic used in:
        -reschedules
        -shrink/expand events
        -next-day overflow
    -Always maintains DB consistency for SlotAllocation

 # 6. Additional Improvements
     
    -Included Enhancements
    -Booking overflow → automatic next-day appointment
    -Future-day booking enable/disable per doctor
    -Cancel appointment API (doctor & patient)
    -Edge cases of elastic scheduling handled
