# Authentication Guide

## Overview

The MyMane CRM uses an employee onboarding and account activation flow. Employees cannot directly log in after being created by an administrator. Instead, they must first activate their account using the activation link sent to their registered company email.

---

# Demo Ops Head Account

Use the following demo account to access the CRM as an **Ops Head**.

| Field        | Value                 |
| ------------ | --------------------- |
| **Email**    | `ops.head@mymane.com` |
| **Password** | `Ops@123`             |

After logging in, the Ops Head can create new employees and assign roles.

---

# Authentication Flow

```text
                     ┌────────────────────┐
                     │  Ops Head Login    │
                     └─────────┬──────────┘
                               │
                               ▼
                Create New Employee Account
                               │
                               ▼
        Employee Record Created in Database
        • Name
        • Company Email
        • Role
        • Password = Empty
        • Mobile = NULL
        • IsRegistered = false
        • IsVerified = false
                               │
                               ▼
             Activation Email Sent Automatically
                               │
                               ▼
 Employee Opens Activation Link from Email

 http://localhost:5173/users/activate-employee

                               │
                               ▼
        Employee Completes Account Activation
        • Company Email
        • Mobile Number
        • Password
        • Confirm Password
                               │
                               ▼
          Account Activated Successfully
        • Password Hash Created
        • Mobile Number Saved
        • IsRegistered = true
        • IsVerified = true
                               │
                               ▼
          Employee Can Login to CRM
```

---

# Employee Account Activation

When an Ops Head creates a new employee:

* A new employee record is created in the database.
* The employee does **not** receive a usable password.
* The account remains inactive until the employee completes the activation process.
* An activation email is automatically sent to the employee's company email address.

The email contains the activation page link:

```text
http://localhost:5173/users/activate-employee
```

---

# Activation Process

The employee should:

1. Open the activation link received in the email.
2. Enter the company email address.
3. Enter the mobile number.
4. Create a password.
5. Confirm the password.
6. Submit the form.

After successful activation:

* Password is securely hashed and stored.
* Mobile number is saved.
* `IsRegistered` is updated to `true`.
* `IsVerified` is updated to `true`.

The employee can now log in to the CRM using their email and newly created password.

---

# Login Flow

## Ops Head

Uses the demo credentials:

```text
Email    : ops.head@mymane.com
Password : Ops@123
```

---

## Employee

After activating the account:

```text
Email    : Company Email
Password : Password created during activation
```

---

# Database State

### Before Activation

| Field        | Value |
| ------------ | ----- |
| PasswordHash | Empty |
| MobileNumber | NULL  |
| IsRegistered | false |
| IsVerified   | false |

---

### After Activation

| Field        | Value                  |
| ------------ | ---------------------- |
| PasswordHash | BCrypt Hashed Password |
| MobileNumber | Employee Mobile Number |
| IsRegistered | true                   |
| IsVerified   | true                   |

---


# Authentication Summary

1. Ops Head logs into the CRM.
2. Ops Head creates an employee.
3. Employee record is created with registration pending.
4. Activation email is sent automatically.
5. Employee opens the activation link.
6. Employee creates a password and verifies the account.
7. Account is activated.
8. Employee logs into the CRM using the registered email and password.

---

# Notes

* Employees cannot log in before activating their account.
* Passwords are never stored in plain text; they are securely hashed using BCrypt.
* The activation link is required only once during the initial account setup.
* After activation, employees use the standard CRM login page for future logins.
