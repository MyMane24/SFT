-- ============================================================
-- MyMane — WhatsApp Automation Migration v2
-- Safe to run multiple times (IF NOT EXISTS / IF NOT EXISTS)
-- ============================================================

-- 1. whatsapp_conversation_states table
CREATE TABLE IF NOT EXISTS whatsapp_conversation_states (
    id                      INT          AUTO_INCREMENT PRIMARY KEY,
    phone                   VARCHAR(20)  NOT NULL,
    step                    VARCHAR(50)  NOT NULL DEFAULT 'idle',
    collected_property_type VARCHAR(100) NULL,
    collected_listing_type  VARCHAR(50)  NULL,
    collected_location      VARCHAR(255) NULL,
    collected_budget        VARCHAR(100) NULL,
    updated_at              DATETIME     NOT NULL
                                DEFAULT CURRENT_TIMESTAMP
                                ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_wa_state_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


-- 2. Add whatsapp_code to media table (stores custom WhatsApp property codes)
--    Example: "VILLA-01" for P12 — clients type this code on WhatsApp to receive the PDF.
ALTER TABLE media
    ADD COLUMN whatsapp_code VARCHAR(50) NULL;

ALTER TABLE media
    ADD UNIQUE KEY uq_media_whatsapp_code (whatsapp_code);

-- 3. Extend media_type enum to include 'pdf'
ALTER TABLE media
    MODIFY COLUMN media_type ENUM('image','video','virtual_tour','pdf') NULL;


-- ✅ Done.
