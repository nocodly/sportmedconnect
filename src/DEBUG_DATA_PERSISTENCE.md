# Data Persistence Debugging Guide

## Complete Data Flow Documentation

This document explains the complete flow of doctor specialties and sports_types data from save to display, with verification steps and expected console output.

---

## Architecture Overview

### Components Involved
1. **DoctorEditProfilePage.jsx** - Form for editing doctor profile
2. **DoctorProfilePage.jsx** - Display page showing doctor profile
3. **RoleContext.jsx** - Manages role switching and data caching
4. **debugLogger.js** - Centralized logging utility

### Database Tables
1. **users** - Basic user information (name, email, role, etc.)
2. **doctors** - Doctor-specific data (specialties, sports_types)

---

## Step-by-Step Verification Checklist

### Step 1: Add Specialties and Sports Types
**Action:** User edits profile and selects specialties/sports types

**Expected Console Output:**