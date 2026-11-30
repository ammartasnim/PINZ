-- Migration: add HAND_TO_HAND delivery method
-- Run ONCE in pgAdmin BEFORE starting the server with the new code.
-- If you get "label already exists", it was already applied — skip it.

ALTER TYPE delivery_method_type ADD VALUE 'HAND_TO_HAND';