CREATE TABLE `browsingHistory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`sessionId` varchar(64) NOT NULL,
	`productId` varchar(255) NOT NULL,
	`productTitle` varchar(500),
	`productType` varchar(255),
	`viewedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `browsingHistory_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cartItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`sessionId` varchar(64) NOT NULL,
	`productId` varchar(255) NOT NULL,
	`variantId` varchar(255) NOT NULL,
	`quantity` int NOT NULL DEFAULT 1,
	`productData` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cartItems_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `storeSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`storeTitle` varchar(255) NOT NULL DEFAULT 'The Artists Show',
	`shopifyStoreDomain` varchar(255),
	`shopifyAccessToken` text,
	`shopifyApiVersion` varchar(20) DEFAULT '2024-10',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `storeSettings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `browsingHistory` ADD CONSTRAINT `browsingHistory_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `cartItems` ADD CONSTRAINT `cartItems_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;