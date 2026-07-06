ALTER TABLE `property_requirements`
  ADD COLUMN `bhk` varchar(20) DEFAULT NULL AFTER `listing_type`,
  ADD COLUMN `food_preference` varchar(10) DEFAULT NULL AFTER `bhk`,
  ADD COLUMN `floor_preference` varchar(10) DEFAULT NULL AFTER `food_preference`,
  ADD COLUMN `loan_required` varchar(10) DEFAULT NULL AFTER `floor_preference`,
  ADD COLUMN `min_area` decimal(18,2) DEFAULT NULL AFTER `loan_required`,
  ADD COLUMN `max_area` decimal(18,2) DEFAULT NULL AFTER `min_area`;
