const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

// Debug: Check if environment variables are loaded
console.log('🔍 Debug: Environment variables loaded');
console.log('🔍 OPENAI_API_KEY exists:', !!process.env.OPENAI_API_KEY);
console.log('🔍 PORT:', process.env.PORT);
console.log('🔍 NODE_ENV:', process.env.NODE_ENV);
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize OpenAI with proper error handling
const openaiApiKey = process.env.OPENAI_API_KEY;
if (!openaiApiKey) {
  console.error('❌ OPENAI_API_KEY not found in environment variables');
  console.log('📝 Please create a .env file with your OpenAI API key');
  console.log('📝 Example: OPENAI_API_KEY="your-api-key-here"');
  process.exit(1);
}

const openai = new OpenAI({
  apiKey: openaiApiKey,
});

// Intent Parser System Prompt
const SYSTEM_PROMPT = `
You are an intent parser.
Convert the user message into JSON actions.
Only output valid JSON.

Supported actions:
- open_app
- open_website
- search
- play
- system_control
- chat

Examples:
User: "Open YouTube and play sad song"
Output:
[
  {"action":"open_website","url":"https://youtube.com"},
  {"action":"search","query":"sad song"},
  {"action":"play"}
]

User: "Open calculator"
Output:
[
  {"action":"open_app","app":"calculator"}
]

User: "Search for cat videos"
Output:
[
  {"action":"search","query":"cat videos"},
  {"action":"play"}
]

User: "Turn up the volume"
Output:
[
  {"action":"system_control","command":"volume_up"}
]

User: "Hello how are you?"
Output:
[
  {"action":"chat","message":"Hello! I'm doing well, thank you for asking!"}
]
`;

console.log('✅ OpenAI API key loaded successfully');

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

// In-memory storage for user data and conversation history
const userMemory = {
  conversations: [],
  userProfile: {
    name: 'User',
    preferences: {},
    lastInteraction: null
  }
};

// Command patterns for multi-step execution
const commandPatterns = {
  open_website: [
    /open\s+(youtube|chatgpt|google|facebook|twitter|instagram|linkedin|github)/i,
    /kholo\s+(youtube|chatgpt|google|facebook|twitter|instagram|linkedin|github)/i,
    /launch\s+(youtube|chatgpt|google|facebook|twitter|instagram|linkedin|github)/i
  ],
  search: [
    /search\s+(for\s+)?(.+)/i,
    /search\s+(.+)/i,
    /dhundo\s+(.+)/i,
    /find\s+(.+)/i
  ],
  play: [
    /play\s+(.+)/i,
    /bajao\s+(.+)/i,
    /start\s+(.+)/i
  ],
  weather: [
    /weather/i,
    /mausam/i,
    /temperature/i
  ],
  time: [
    /time/i,
    /samay/i,
    /ghadi/i
  ]
};

// Parse multi-step commands
function parseCommands(input) {
  const commands = [];
  const lowerInput = input.toLowerCase();
  
  // Check for website opening
  for (const pattern of commandPatterns.open_website) {
    const match = input.match(pattern);
    if (match) {
      const site = match[1].toLowerCase();
      const urls = {
        youtube: 'https://youtube.com',
        chatgpt: 'https://chat.openai.com',
        google: 'https://google.com',
        facebook: 'https://facebook.com',
        twitter: 'https://twitter.com',
        instagram: 'https://instagram.com',
        linkedin: 'https://linkedin.com',
        github: 'https://github.com'
      };
      
      if (urls[site]) {
        commands.push({
          action: 'open_website',
          url: urls[site],
          description: `Opening ${site}...`
        });
      }
      break;
    }
  }
  
  // Check for search commands
  for (const pattern of commandPatterns.search) {
    const match = input.match(pattern);
    if (match) {
      const query = match[match.length - 1].trim();
      commands.push({
        action: 'search',
        query: query,
        description: `Searching for ${query}...`
      });
      break;
    }
  }
  
  // Check for play commands
  for (const pattern of commandPatterns.play) {
    const match = input.match(pattern);
    if (match) {
      const query = match[1].trim();
      commands.push({
        action: 'play',
        query: query,
        description: `Playing ${query}...`
      });
      break;
    }
  }
  
  // Check for weather
  for (const pattern of commandPatterns.weather) {
    if (pattern.test(input)) {
      commands.push({
        action: 'weather',
        description: 'Getting weather information...'
      });
      break;
    }
  }
  
  // Check for time
  for (const pattern of commandPatterns.time) {
    if (pattern.test(input)) {
      commands.push({
        action: 'time',
        description: 'Getting current time...'
      });
      break;
    }
  }
  
  return commands;
}

// AI Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message, userId = 'default' } = req.body;
    
    if (!message) {
      return res.status(400).json({ 
        error: 'Message is required',
        response: 'Please provide a message for me to respond to.'
      });
    }
    
    // Store user message in memory
    userMemory.conversations.push({
      role: 'user',
      content: message,
      timestamp: new Date().toISOString()
    });
    
    // Parse commands
    const commands = parseCommands(message);
    
    // Build conversation history for AI context
    const conversationHistory = userMemory.conversations.slice(-10).map(msg => ({
      role: msg.role,
      content: msg.content
    }));
    
    // System prompt for AI personality
    const systemPrompt = `You are a soft-spoken, calm, and emotionally intelligent female AI assistant. 
    Your personality traits:
    - Speak naturally and warmly, like a caring human friend
    - Use gentle, reassuring language
    - Show empathy and understanding
    - Be helpful and supportive
    - Avoid being robotic or overly formal
    - Respond to emotions in the user's message
    - Keep responses concise but warm
    
    You can understand both English and Hindi mixed language. When you detect actionable commands, 
    help the user by acknowledging what you'll do for them.`;
    
    // Make API call to OpenAI
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        ...conversationHistory,
        { role: 'user', content: message }
      ],
      max_tokens: 300,
      temperature: 0.7,
    });
    
    const aiResponse = completion.choices[0].message.content;
    
    // Store AI response in memory
    userMemory.conversations.push({
      role: 'assistant',
      content: aiResponse,
      timestamp: new Date().toISOString()
    });
    
    // Update last interaction
    userMemory.userProfile.lastInteraction = new Date().toISOString();
    
    // Keep only last 50 conversations
    if (userMemory.conversations.length > 50) {
      userMemory.conversations = userMemory.conversations.slice(-50);
    }
    
    res.json({
      response: aiResponse,
      commands: commands,
      timestamp: new Date().toISOString(),
      memory: {
        conversationCount: userMemory.conversations.length,
        lastInteraction: userMemory.userProfile.lastInteraction
      }
    });
    
  } catch (error) {
    console.error('OpenAI API Error:', error);
    
    let errorMessage = 'I apologize, but I\'m having trouble processing your request right now.';
    
    if (error.code === 'insufficient_quota') {
      errorMessage = 'I\'m sorry, but the AI service is currently unavailable due to usage limits.';
    } else if (error.code === 'invalid_api_key') {
      errorMessage = 'There\'s an issue with my configuration. Please check the API key.';
    } else if (error.message.includes('timeout')) {
      errorMessage = 'The request took too long. Please try again.';
    }
    
    res.status(500).json({
      error: error.message,
      response: errorMessage,
      timestamp: new Date().toISOString()
    });
  }
});

// Get conversation history
app.get('/api/memory/:userId?', (req, res) => {
  const userId = req.params.userId || 'default';
  res.json({
    conversations: userMemory.conversations.slice(-20),
    profile: userMemory.userProfile,
    timestamp: new Date().toISOString()
  });
});

// Clear conversation history
app.delete('/api/memory/:userId?', (req, res) => {
  userMemory.conversations = [];
  userMemory.userProfile.lastInteraction = null;
  res.json({
    message: 'Memory cleared successfully',
    timestamp: new Date().toISOString()
  });
});

// Intent Parser endpoint
app.post('/api/intent', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({ 
        error: 'Message is required for intent parsing'
      });
    }
    
    console.log(`🔍 Parsing intent for: "${message}"`);
    
    // Use OpenAI to parse intent
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: message }
      ],
      max_tokens: 150,
      temperature: 0.1, // Low temperature for consistent parsing
    });
    
    const intentResponse = completion.choices[0].message.content;
    console.log(`🎯 Intent parsed: ${intentResponse}`);
    
    // Parse JSON response
    let actions;
    try {
      actions = JSON.parse(intentResponse);
    } catch (parseError) {
      console.error('❌ Failed to parse intent JSON:', parseError);
      // Fallback to simple chat action
      actions = [{ action: 'chat', message: 'I understand you want to chat. How can I help you?' }];
    }
    
    // Execute actions based on parsed intent
    const results = await executeIntentActions(actions);
    
    res.json({
      original_message: message,
      parsed_actions: actions,
      executed_results: results,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Intent Parser Error:', error);
    
    let errorMessage = 'Intent parsing failed';
    
    if (error.code === 'insufficient_quota') {
      errorMessage = 'Intent parsing unavailable due to API limits';
    } else if (error.code === 'invalid_api_key') {
      errorMessage = 'API key error for intent parsing';
    }
    
    res.status(500).json({
      error: error.message,
      message: errorMessage,
      timestamp: new Date().toISOString()
    });
  }
});

// Execute parsed intent actions
async function executeIntentActions(actions) {
  const results = [];
  
  for (const action of actions) {
    try {
      switch (action.action) {
        case 'open_website':
          results.push({
            action: action.action,
            url: action.url,
            description: `Opening ${action.url}...`,
            executed: true
          });
          break;
          
        case 'search':
          results.push({
            action: action.action,
            query: action.query,
            url: `https://www.google.com/search?q=${encodeURIComponent(action.query)}`,
            description: `Searching for ${action.query}...`,
            executed: true
          });
          break;
          
        case 'play':
          results.push({
            action: action.action,
            query: action.query || 'music',
            url: `https://www.youtube.com/results?search_query=${encodeURIComponent(action.query || 'music')}`,
            description: `Playing ${action.query || 'music'}...`,
            executed: true
          });
          break;
          
        case 'open_app':
          results.push({
            action: action.action,
            app: action.app,
            description: `Opening ${action.app}...`,
            executed: true
          });
          break;
          
        case 'system_control':
          results.push({
            action: action.action,
            command: action.command,
            description: `Executing system command: ${action.command}...`,
            executed: true
          });
          break;
          
        case 'chat':
          results.push({
            action: action.action,
            message: action.message,
            description: 'Chat response',
            executed: true
          });
          break;
          
        default:
          results.push({
            action: action.action,
            description: `Unknown action: ${action.action}`,
            executed: false
          });
      }
    } catch (error) {
      results.push({
        action: action.action,
        error: error.message,
        executed: false
      });
    }
  }
  
  return results;
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    response: 'I encountered an unexpected error. Please try again.',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    response: 'I don\'t know how to handle that request.',
    timestamp: new Date().toISOString()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 AI Voice Assistant Server running on port ${PORT}`);
  console.log(`🌐 Open http://localhost:${PORT} in your browser`);
  
  if (!process.env.OPENAI_API_KEY) {
    console.warn('⚠️  Warning: OPENAI_API_KEY not found in environment variables');
    console.log('📝 Please create a .env file with your OpenAI API key');
  }
});

module.exports = app;
