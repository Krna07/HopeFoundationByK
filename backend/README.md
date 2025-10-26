# Charity Platform Backend

A comprehensive backend API for the Charity Platform that connects donors with people in need.

## Features

- **User Authentication & Authorization**: JWT-based auth with role-based access control
- **User Verification System**: Document verification for needy users
- **Help Request Management**: Create, update, and manage help requests
- **Donation Processing**: Secure payment processing with Stripe
- **Real-time Chat**: Socket.io powered messaging between users
- **File Upload**: Cloudinary integration for document and image uploads
- **Admin Dashboard**: Comprehensive admin panel for platform management
- **RESTful API**: Well-structured REST endpoints with validation

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Real-time**: Socket.io
- **Payment Processing**: Stripe
- **File Storage**: Cloudinary
- **Validation**: Express Validator
- **Security**: Helmet, CORS, Rate Limiting

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or cloud)
- Stripe account (for payments)
- Cloudinary account (for file uploads)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   ```
   
   Update the `.env` file with your configuration:
   - MongoDB connection string
   - JWT secret key
   - Stripe API keys
   - Cloudinary credentials

4. **Start the server**
   ```bash
   # Development mode with auto-reload
   npm run dev
   
   # Production mode
   npm start
   ```

The server will start on `http://localhost:3001`

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/change-password` - Change password

### Donor Routes
- `GET /api/donor/dashboard` - Donor dashboard data
- `GET /api/donor/donations` - Donation history
- `GET /api/donor/recommendations` - Personalized recommendations
- `GET /api/donor/impact` - Impact metrics

### Needy User Routes
- `POST /api/needy/submit-verification` - Submit verification documents
- `GET /api/needy/verification-status` - Get verification status
- `POST /api/needy/help-request` - Create help request
- `GET /api/needy/help-requests` - Get user's help requests

### Donations
- `POST /api/donations/create-payment-intent` - Create payment intent
- `POST /api/donations/confirm` - Confirm donation
- `GET /api/donations/recent` - Recent donations feed
- `GET /api/donations/stats` - Donation statistics

### Chat
- `GET /api/chat/conversations` - Get conversations
- `GET /api/chat/messages/:otherUserId` - Get messages
- `POST /api/chat/send` - Send message
- `GET /api/chat/unread-count` - Get unread count

### Admin
- `GET /api/admin/dashboard` - Admin dashboard
- `GET /api/admin/pending-verifications` - Pending verifications
- `POST /api/admin/verify-user/:userId` - Approve/reject verification
- `GET /api/admin/users` - Get all users

### File Upload
- `POST /api/upload/document` - Upload documents
- `POST /api/upload/video` - Upload videos
- `POST /api/upload/image` - Upload images
- `DELETE /api/upload/:fileId` - Delete file

## Database Models

### User Model
- Basic user information (name, email, phone, location)
- Role-based fields (donor/needy profiles)
- Verification documents and status
- Authentication fields

### Donation Model
- Donation details and payment information
- Donor and recipient references
- Status tracking and metadata

### HelpRequest Model
- Help request details and media
- Funding progress and milestones
- Location and urgency information

### Message Model
- Chat messages between users
- Conversation management
- Read status and timestamps

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Role-based Access Control**: Different permissions for donors, needy users, and admins
- **Input Validation**: Comprehensive validation using Express Validator
- **Rate Limiting**: Protection against abuse and spam
- **CORS Configuration**: Secure cross-origin resource sharing
- **Helmet**: Security headers for protection
- **Password Hashing**: Bcrypt for secure password storage

## Real-time Features

The application uses Socket.io for real-time functionality:

- **Live Chat**: Instant messaging between users
- **Donation Notifications**: Real-time donation alerts
- **Online Status**: User presence indicators
- **Typing Indicators**: Live typing status in chat

## Payment Processing

Secure payment processing with Stripe:

- **Payment Intents**: Secure payment flow
- **Webhook Handling**: Automatic payment confirmation
- **Refund Support**: Automated refund processing
- **Multiple Currencies**: Support for USD, EUR, GBP, INR

## File Upload System

Cloudinary integration for file management:

- **Document Upload**: ID proofs, income certificates
- **Image Upload**: Profile pictures, help request images
- **Video Upload**: Verification videos
- **Automatic Optimization**: Image compression and format conversion

## Error Handling

Comprehensive error handling system:

- **Centralized Error Handler**: Consistent error responses
- **Validation Errors**: Detailed validation feedback
- **Database Errors**: Mongoose error handling
- **Payment Errors**: Stripe error processing

## Development

### Running Tests
```bash
npm test
```

### Code Structure
```
backend/
├── config/          # Database and configuration
├── middleware/      # Authentication and error handling
├── models/          # Database models
├── routes/          # API route handlers
├── utils/           # Utility functions
├── server.js        # Main server file
└── package.json     # Dependencies and scripts
```

### Environment Variables
See `.env.example` for all required environment variables.

## Deployment

The backend is ready for deployment on platforms like:
- Heroku
- AWS EC2
- DigitalOcean
- Railway
- Render

Make sure to:
1. Set all environment variables
2. Use a production MongoDB instance
3. Configure proper CORS settings
4. Set up SSL certificates
5. Configure webhook endpoints for Stripe

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.