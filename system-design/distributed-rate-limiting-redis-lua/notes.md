# Distributed Rate Limiting via Redis & Lua

## The Problem
In-memory rate limiters fail in horizontal scale deployments. Multiple instances of Node.js servers need a shared, atomic state to enforce strict API limits.

## Why Sliding Window Log with Lua?
- **Fixed Window** allows bursts at window boundaries (2x traffic spike).
- **Sliding Window Counter** approximates counts.
- **Sliding Window Log** via Redis Sorted Sets (`ZSET`) gives exact precision.
- **Lua Scripts** ensure atomicity: check and update operations happen in a single Redis evaluation cycle without race conditions.

## Architecture
1. Client request hits API Gateway / Node Service.
2. Service executes Redis EVAL command with user identifier and timestamp.
3. Lua script removes old entries outside the time window, counts remaining elements, and adds the current request timestamp if under the limit.
4. Returns remaining tokens and TTL.