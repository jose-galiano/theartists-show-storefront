# Project TODO

## Core Infrastructure
- [x] Install Shopify API and Vercel Blob dependencies
- [x] Design database schema for store settings and user browsing history
- [x] Set up admin settings backend with tRPC procedures

## Shopify Integration
- [x] Create Shopify API client wrapper
- [x] Implement product fetching from Shopify
- [x] Implement collection fetching from Shopify
- [x] Handle Shopify API rate limiting and error handling

## Image Caching (S3 Storage)
- [x] Set up S3 storage configuration
- [x] Implement image caching system for product images
- [x] Create asset upload/retrieval helpers

## Admin Panel
- [x] Create admin settings page UI
- [x] Build store title configuration form
- [x] Build Shopify credentials configuration form (API key, store URL, access token)
- [x] Add settings validation and save functionality

## Homepage & Product Display
- [x] Create homepage layout with responsive grid
- [x] Build product card component with images, names, and prices
- [x] Add hover effects to product cards
- [ ] Implement product filtering by collection/category
- [x] Implement product search functionality
- [x] Add loading states and error handling

## Shopping Cart
- [x] Design cart state management (React context or zustand)
- [x] Implement add to cart functionality
- [x] Create cart UI component with item list
- [x] Add quantity adjustment and remove item features
- [x] Persist cart state in localStorage

## Product Detail Page
- [x] Create product detail page route
- [x] Display full product description and images
- [x] Implement variant selection (size, color, etc.)
- [x] Add to cart from detail page
- [ ] Show related products section

## LLM Product Recommendations
- [x] Track user browsing history in database
- [x] Create LLM prompt for personalized recommendations
- [x] Build recommendation engine using invokeLLM
- [x] Display recommended products on homepage
- [x] Update recommendations based on cart contents

## Testing & Deployment
- [ ] Write vitest tests for Shopify API integration
- [x] Write vitest tests for admin settings procedures
- [ ] Write vitest tests for recommendation system
- [x] Write vitest tests for cart functionality
- [ ] Create GitHub repository
- [ ] Push code to GitHub
- [ ] Create initial checkpoint
