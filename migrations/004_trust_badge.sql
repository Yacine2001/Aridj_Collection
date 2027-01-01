-- Aridj Collection — trust badge #1 copy update
-- "Modèles variés" / "موديلات متنوعة" -> "Paiement à la livraison" / "الدفع عند الاستلام"
-- Idempotent: replace() no-ops once the old wording is gone, so replays are safe.

UPDATE store_settings
SET value_fr = replace(value_fr, 'Modèles variés', 'Paiement à la livraison'),
    value_ar = replace(value_ar, 'موديلات متنوعة', 'الدفع عند الاستلام')
WHERE key = 'trust';
