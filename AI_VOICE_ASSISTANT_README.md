# AI Voice Assistant

A complete, advanced AI voice assistant web application with intelligent behavior, multi-step command execution, and a futuristic cinematic UI.

## Features

### 🎤 Voice System
- **Speech Recognition**: Web Speech API with proper error handling
- **Voice Synthesis**: Natural female voice with customizable settings
- **Permission Management**: Handles microphone permissions gracefully
- **State Management**: Prevents infinite loops and stuck states

### 🧠 AI Brain
- **OpenAI Integration**: Real AI responses via GPT-3.5-turbo
- **Personality**: Soft, calm, emotionally intelligent female assistant
- **Multi-language**: Supports English and Hindi mixed input
- **Context Awareness**: Remembers conversation history

### ⚡ Multi-Step Commands
- **Natural Language Processing**: Understands complex commands
- **Sequential Execution**: Executes multiple actions in order
- **Smart Parsing**: Converts speech into structured actions
- **Action Types**: Open websites, search, play media, get weather/time

### 🎨 Cinematic UI
- **Futuristic Design**: Dark theme with neon accents
- **Animated Avatar**: Breathing, pulsing AI face with expressions
- **Real-time Feedback**: Live status indicators and waveforms
- **Responsive Layout**: Works on all screen sizes

### 💾 Memory System
- **Conversation History**: Stores all interactions
- **User Profile**: Remembers preferences and patterns
- **Persistent Storage**: Backend memory management
- **Clear Function**: Option to reset conversation

### 🛡️ Error Handling
- **Comprehensive Coverage**: Handles all possible errors
- **User-Friendly Messages**: Clear, helpful error descriptions
- **Graceful Degradation**: Works even when some features fail
- **Network Awareness**: Detects connectivity issues

## Installation

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- OpenAI API key

### Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Set up environment variables**:
   ```bash
   copy .env.example .env
   ```
   Edit `.env` and add your OpenAI API key:
   ```
   OPENAI_API_KEY=your_openai_api_key_here
   PORT=3000
   NODE_ENV=development
   ```

3. **Start the server**:
   ```bash
   npm start
   ```
   For development with auto-reload:
   ```bash
   npm run dev
   ```

4. **Open your browser** and navigate to:
   ```
   http://localhost:3000
   ```

## Usage

### Voice Commands
- **Click the microphone button** or press **Space** to start listening
- **Speak naturally** in English or Hindi
- **Example commands**:
  - "Open YouTube and play sad song"
  - "Weather kya hai?"
  - "ChatGPT kholo"
  - "Search for latest news"
  - "What time is it?"

### Keyboard Shortcuts
- **Space**: Toggle voice listening
- **Mute Button**: Toggle voice output

### UI Controls
- **Voice Button**: Start/stop voice recognition
- **Mute Button**: Enable/disable voice output
- **Clear History**: Reset conversation memory
- **Status Indicators**: Monitor system health

## Command Examples

### Website Commands
- "Open YouTube" → Opens YouTube
- "Facebook kholo" → Opens Facebook
- "Launch ChatGPT" → Opens ChatGPT

### Search Commands
- "Search for cat videos" → Google search
- "Find weather updates" → Google search
- "Dhundo latest news" → Google search

### Play Commands
- "Play sad song" → YouTube search
- "Bajao classical music" → YouTube search
- "Start meditation music" → YouTube search

### Information Commands
- "What's the weather?" → Opens weather.com
- "Mausam kaisa hai?" → Opens weather.com
- "What time is it?" → Shows current time

## Technical Architecture

### Backend (Node.js + Express)
- **RESTful API**: Clean JSON endpoints
- **OpenAI Integration**: GPT-3.5-turbo for AI responses
- **Memory Management**: In-memory storage with persistence options
- **Error Handling**: Comprehensive error catching and reporting
- **Security**: Helmet.js, CORS, input validation

### Frontend (Vanilla JavaScript)
- **Web Speech API**: Voice recognition and synthesis
- **State Management**: Centralized state handling
- **Event System**: Clean event-driven architecture
- **Responsive Design**: Mobile-first CSS Grid/Flexbox
- **Animations**: CSS3 and JavaScript animations

### Voice Processing
- **Recognition**: Continuous = false, Interim = false
- **Synthesis**: Rate = 0.9, Pitch = 1.0
- **Voice Selection**: Prioritizes female voices
- **Error Recovery**: Automatic retry mechanisms

## Browser Compatibility

### Supported Browsers
- **Chrome** (Recommended): Full feature support
- **Edge**: Full feature support
- **Firefox**: Limited support (no Web Speech API)
- **Safari**: Limited support (no Web Speech API)

### Required Features
- **Web Speech API**: For voice recognition
- **Speech Synthesis API**: For voice output
- **ES6+**: Modern JavaScript features
- **CSS3**: Animations and Grid layout

## Troubleshooting

### Common Issues

#### Microphone Access Denied
- **Solution**: Allow microphone access in browser settings
- **Check**: Click the lock icon in address bar → Microphone → Allow

#### Voice Not Working
- **Check**: Browser compatibility (Chrome/Edge recommended)
- **Verify**: Microphone is connected and working
- **Test**: Try using voice in other applications

#### Server Not Running
- **Check**: Node.js is installed correctly
- **Verify**: Port 3000 is not in use
- **Test**: Run `npm start` and check console output

#### OpenAI API Errors
- **Check**: API key is valid and has credits
- **Verify**: `.env` file is configured correctly
- **Test**: API key with OpenAI's test endpoint

### Debug Mode
Enable debug logging in browser console:
```javascript
localStorage.setItem('debug', 'true');
```

## Development

### Project Structure
```
├── server.js              # Express server and API endpoints
├── package.json           # Dependencies and scripts
├── .env.example          # Environment variables template
├── public/
│   ├── index.html        # Main HTML file
│   ├── style.css         # Styling and animations
│   └── app.js            # Frontend JavaScript
└── AI_VOICE_ASSISTANT_README.md  # This file
```

### API Endpoints

#### POST /api/chat
```json
{
  "message": "User input text",
  "userId": "optional-user-id"
}
```

Response:
```json
{
  "response": "AI response text",
  "commands": [
    {
      "action": "open_website",
      "url": "https://youtube.com",
      "description": "Opening YouTube..."
    }
  ],
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### GET /api/memory/:userId?
Get conversation history and user profile.

#### DELETE /api/memory/:userId?
Clear conversation history.

#### GET /api/health
Health check endpoint.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review browser compatibility
3. Verify environment setup
4. Create an issue with detailed information

---

**Enjoy your AI Voice Assistant! 🚀**
