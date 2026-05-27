class AIVoiceAssistant {
    constructor() {
        console.log('🚀 Starting AI Voice Assistant initialization...');
        
        try {
            this.initializeElements();
            console.log('✅ Elements initialized');
            
            this.initializeState();
            console.log('✅ State initialized');
            this.setState('initializing');
            
            // Initialize async components with proper error handling
            this.initializeAsyncComponents();
            
            this.setupEventListeners();
            console.log('✅ Event listeners setup');
            
            this.startClock();
            console.log('✅ Clock started');
            
            // Always hide loading screen after max 5 seconds
            setTimeout(() => {
                this.hideLoading();
                this.setState('idle'); // Ensure we end in idle state
                console.log('⏰ Loading screen hidden by timeout');
            }, 5000);
            
        } catch (error) {
            console.error('❌ Critical initialization error:', error);
            this.hideLoading();
            this.setState('idle'); // Ensure we end in idle state even on error
            this.showError('Failed to initialize assistant. Some features may not work.');
        }
    }

    async initializeAsyncComponents() {
        console.log('🔄 Starting async component initialization...');
        
        const initTasks = [
            { name: 'Voice Synthesis', fn: this.initializeVoiceSynthesis.bind(this) },
            { name: 'Voice Recognition', fn: this.initializeVoiceRecognition.bind(this) },
            { name: 'Backend Connection', fn: this.checkBackendConnection.bind(this) }
        ];
        
        for (const task of initTasks) {
            try {
                console.log(`⏳ Initializing ${task.name}...`);
                await Promise.race([
                    task.fn(),
                    new Promise((_, reject) => 
                        setTimeout(() => reject(new Error('Timeout')), 5000)
                    )
                ]);
                console.log(`✅ ${task.name} initialized successfully`);
            } catch (error) {
                console.warn(`⚠️ ${task.name} failed:`, error.message);
                // Don't throw, continue with other components
            }
        }
        
        console.log('🎉 Async initialization completed');
    }

    initializeElements() {
        // UI Elements
        this.voiceBtn = document.getElementById('voice-btn');
        this.textBtn = document.getElementById('text-btn');
        this.muteBtn = document.getElementById('mute-btn');
        this.transcriptText = document.getElementById('transcript-text');
        this.textInput = document.getElementById('text-input');
        this.chatInput = document.getElementById('chat-input');
        this.sendBtn = document.getElementById('send-btn');
        this.chatMessages = document.getElementById('chat-messages');
        this.assistantState = document.getElementById('assistant-state');
        this.currentTime = document.getElementById('current-time');
        this.conversationHistory = document.getElementById('conversation-history');
        this.voiceWaveform = document.getElementById('voice-waveform');
        this.aiAvatar = document.getElementById('ai-avatar');
        
        // Status indicators
        this.micStatus = document.getElementById('mic-status');
        this.aiStatus = document.getElementById('ai-status');
        this.networkStatus = document.getElementById('network-status');
        
        // Modal elements
        this.errorModal = document.getElementById('error-modal');
        this.errorMessage = document.getElementById('error-message');
        this.modalClose = document.getElementById('modal-close');
        this.loadingOverlay = document.getElementById('loading-overlay');
        this.clearHistoryBtn = document.getElementById('clear-history');
    }

    initializeState() {
        this.state = {
            isListening: false,
            isProcessing: false,
            isSpeaking: false,
            isMuted: false,
            conversationCount: 0
        };
        
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.currentVoice = null;
        
        // Initialize status indicators
        this.updateStatus('mic', 'inactive');
        this.updateStatus('ai', 'active');
        this.updateStatus('network', 'active');
    }

    async initializeVoiceRecognition() {
        console.log('🎤 Starting voice recognition initialization...');
        
        // Check browser support
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            console.warn('⚠️ Speech recognition not supported in this browser');
            this.updateVoiceRecognitionStatus(false);
            return; // Don't show error, just continue without voice recognition
        }

        try {
            // Request microphone permission with timeout
            await Promise.race([
                this.requestMicrophonePermission(),
                new Promise((_, reject) => 
                    setTimeout(() => reject(new Error('Permission request timeout')), 3000)
                )
            ]);
            
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            
            // Configure recognition for better distance pickup
            this.recognition.continuous = false;
            this.recognition.interimResults = true;
            this.recognition.lang = 'en-US';
            this.recognition.maxAlternatives = 3;
            this.recognition.grammars = null;
            
            // Set up event handlers
            this.setupRecognitionEvents();
            
            console.log('✅ Voice recognition initialized successfully');
            this.updateVoiceRecognitionStatus(true);
            
        } catch (error) {
            console.warn('⚠️ Voice recognition failed:', error.message);
            this.updateVoiceRecognitionStatus(false);
            // Don't show error modal, just continue without voice recognition
            // Voice synthesis will still work
        }
    }

    updateVoiceRecognitionStatus(available) {
        if (available) {
            console.log('🎤 Voice recognition is available');
            this.voiceRecognitionAvailable = true;
        } else {
            console.log('🔇 Voice recognition is unavailable');
            this.voiceRecognitionAvailable = false;
            
            // Update voice button to show recognition unavailable but synthesis works
            if (this.voiceBtn) {
                this.voiceBtn.disabled = false;
                this.voiceBtn.style.opacity = '0.8';
                this.voiceBtn.querySelector('.btn-text').textContent = 'Voice Recognition Unavailable';
            }
            
            // Add notification to chat
            this.addChatMessage('system', 'Voice recognition is unavailable in this browser, but voice synthesis works. You can use text input to communicate with me.');
        }
    }

    disableVoiceRecognitionOnly() {
        console.log('🔇 Disabling voice recognition only, keeping voice synthesis');
        
        // Disable voice recognition only, keep voice synthesis
        if (this.voiceBtn) {
            this.voiceBtn.disabled = true;
            this.voiceBtn.style.opacity = '0.5';
            this.voiceBtn.querySelector('.btn-text').textContent = 'Voice Recognition Unavailable';
        }
        
        // Add notification to chat
        this.addChatMessage('system', 'Voice recognition is unavailable. You can use text input to communicate with me.');
    }

    disableVoiceRecognition() {
        console.log('🔇 Disabling voice recognition due to initialization failure');
        
        // Disable voice recognition only, keep voice synthesis
        if (this.voiceBtn) {
            this.voiceBtn.disabled = true;
            this.voiceBtn.style.opacity = '0.5';
            this.voiceBtn.querySelector('.btn-text').textContent = 'Voice Recognition Unavailable';
        }
        
        // Add notification to chat
        this.addChatMessage('system', 'Voice recognition is unavailable. You can use text input to communicate with me.');
    }

    disableVoiceFeatures() {
        console.log('🔇 Disabling voice features due to initialization failure');
        
        // Disable voice button
        if (this.voiceBtn) {
            this.voiceBtn.disabled = true;
            this.voiceBtn.style.opacity = '0.5';
            this.voiceBtn.querySelector('.btn-text').textContent = 'Voice Unavailable';
        }
        
        // Ensure text input is available
        if (this.textInput) {
            this.textInput.style.display = 'block';
            this.transcriptText.style.display = 'none';
        }
        
        // Add notification to chat
        this.addChatMessage('system', 'Voice features are unavailable. You can use text input to communicate with me.');
    }

    async requestMicrophonePermission() {
        try {
            console.log('🎤 Requesting microphone permission...');
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                    sampleRate: 44100
                } 
            });
            stream.getTracks().forEach(track => track.stop());
            console.log('✅ Microphone permission granted');
            return true;
        } catch (error) {
            console.warn('⚠️ Microphone permission denied:', error.message);
            throw new Error('Microphone access denied');
        }
    }

    async checkBackendConnection() {
        console.log('🌐 Checking backend connection...');
        
        try {
            const response = await fetch('/api/health', {
                method: 'GET',
                timeout: 5000
            });
            
            if (response.ok) {
                console.log('✅ Backend connection successful');
                this.updateStatus('network', 'active');
                return true;
            } else {
                throw new Error(`Backend returned ${response.status}`);
            }
        } catch (error) {
            console.warn('⚠️ Backend connection failed:', error.message);
            this.updateStatus('network', 'inactive');
            // Don't throw, just continue with offline mode
            return false;
        }
    }

    setupRecognitionEvents() {
        // Event handlers
        this.recognition.onstart = () => {
            console.log('Speech recognition started');
            this.setState('listening');
            this.updateStatus('mic', 'active');
            this.voiceWaveform.classList.add('active');
            this.transcriptText.textContent = 'Listening...';
            this.voiceBtn.classList.add('active');
            this.voiceBtn.querySelector('.btn-text').textContent = 'Listening...';
        };

        this.recognition.onresult = (event) => {
            let finalTranscript = '';
            let interimTranscript = '';
            
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const result = event.results[i];
                if (result.isFinal) {
                    finalTranscript += result[0].transcript;
                } else {
                    interimTranscript += result[0].transcript;
                }
            }
            
            // Show interim results for better user feedback
            if (interimTranscript) {
                this.transcriptText.textContent = interimTranscript + '...';
                console.log('Interim result:', interimTranscript);
            }
            
            // Process final result
            if (finalTranscript) {
                const confidence = event.results[event.results.length - 1][0].confidence;
                console.log('Final result:', finalTranscript, 'Confidence:', confidence);
                this.transcriptText.textContent = finalTranscript;
                
                // Stop listening immediately after getting result
                this.stopListening();
                
                // Process the transcript
                this.processUserInput(finalTranscript);
            }
        };

        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            let errorMessage = 'Speech recognition error occurred.';
            
            switch (event.error) {
                case 'no-speech':
                    errorMessage = 'No speech detected. Please try again.';
                    break;
                case 'audio-capture':
                    errorMessage = 'Microphone not available. Please check your microphone.';
                    break;
                case 'not-allowed':
                    errorMessage = 'Microphone access denied. Please allow microphone access and try again.';
                    break;
                case 'network':
                    errorMessage = 'Network error. Please check your internet connection.';
                    break;
                default:
                    errorMessage = `Recognition error: ${event.error}`;
            }
            
            this.showError(errorMessage);
            this.stopListening();
        };

        this.recognition.onend = () => {
            console.log('Speech recognition ended');
            this.stopListening();
        };
    }

    async initializeVoiceSynthesis() {
        console.log('🔊 Starting voice synthesis initialization...');
        
        // Check if speech synthesis is supported
        if (!('speechSynthesis' in window)) {
            console.error('❌ Speech synthesis not supported in this browser');
            this.updateStatus('mic', 'inactive');
            return false;
        }

        try {
            // Initialize speech synthesis
            this.synthesis = window.speechSynthesis;
            console.log('✅ Speech synthesis API available');
            
            // Wait for voices to be loaded
            await this.waitForVoices();
            
            // Load and select voice
            await this.selectBestVoice();
            
            // Set up voice change listener
            this.synthesis.onvoiceschanged = () => {
                console.log('🔄 Voices changed, reloading...');
                this.selectBestVoice();
            };
            
            console.log('✅ Voice synthesis initialized successfully');
            this.updateStatus('mic', 'active');
            
            // Test voice synthesis
            await this.testVoiceSynthesis();
            
            return true;
        } catch (error) {
            console.error('❌ Voice synthesis initialization failed:', error);
            this.updateStatus('mic', 'inactive');
            return false;
        }
    }

    async waitForVoices() {
        return new Promise((resolve) => {
            const voices = this.synthesis.getVoices();
            
            if (voices.length > 0) {
                console.log(`🔊 Found ${voices.length} voices immediately`);
                resolve(voices);
            } else {
                console.log('⏳ Waiting for voices to load...');
                
                // Set up listener for voiceschanged event
                const voicesChangedHandler = () => {
                    const voices = this.synthesis.getVoices();
                    if (voices.length > 0) {
                        console.log(`🔊 Voices loaded: ${voices.length} voices found`);
                        this.synthesis.removeEventListener('voiceschanged', voicesChangedHandler);
                        resolve(voices);
                    }
                };
                
                this.synthesis.addEventListener('voiceschanged', voicesChangedHandler);
                
                // Timeout after 3 seconds
                setTimeout(() => {
                    this.synthesis.removeEventListener('voiceschanged', voicesChangedHandler);
                    console.log('⏰ Voice loading timeout, using available voices');
                    resolve(this.synthesis.getVoices());
                }, 3000);
            }
        });
    }

    async selectBestVoice() {
        const voices = this.synthesis.getVoices();
        
        if (voices.length === 0) {
            console.warn('⚠️ No voices available');
            return false;
        }
        
        console.log('🔊 Available voices:');
        voices.forEach((voice, index) => {
            console.log(`  ${index + 1}. ${voice.name} (${voice.lang}) - ${voice.gender || 'unknown'}`);
        });
        
        // Prioritize natural female voices
        const preferredVoices = [
            'Google UK English Female',
            'Microsoft Zira',
            'Microsoft Aria', 
            'Microsoft Hazel',
            'Google US English Female',
            'Samantha',
            'Karen',
            'Moira',
            'Tessa',
            'Veena'
        ];
        
        // Try to find preferred voice
        for (const preferredName of preferredVoices) {
            const voice = voices.find(v => v.name.includes(preferredName));
            if (voice) {
                this.currentVoice = voice;
                console.log(`✅ Selected preferred voice: ${voice.name}`);
                return true;
            }
        }
        
        // Fallback to English female voice
        const englishFemale = voices.find(v => 
            v.lang.startsWith('en') && 
            (v.name.toLowerCase().includes('female') || 
             v.gender === 'female' ||
             v.name.toLowerCase().includes('woman'))
        );
        
        if (englishFemale) {
            this.currentVoice = englishFemale;
            console.log(`✅ Selected English female voice: ${englishFemale.name}`);
            return true;
        }
        
        // Fallback to any English voice
        const englishVoice = voices.find(v => v.lang.startsWith('en'));
        if (englishVoice) {
            this.currentVoice = englishVoice;
            console.log(`✅ Selected English voice: ${englishVoice.name}`);
            return true;
        }
        
        // Last resort - first available voice
        this.currentVoice = voices[0];
        console.log(`⚠️ Using fallback voice: ${this.currentVoice.name}`);
        return true;
    }

    async testVoiceSynthesis() {
        if (!this.currentVoice) {
            console.warn('⚠️ No voice selected for testing');
            return;
        }
        
        console.log('🎤 Testing voice synthesis...');
        
        try {
            const testUtterance = new SpeechSynthesisUtterance('Voice system ready');
            testUtterance.voice = this.currentVoice;
            testUtterance.rate = 0.9;
            testUtterance.pitch = 1.0;
            testUtterance.volume = 0.3; // Low volume for test
            
            await new Promise((resolve, reject) => {
                testUtterance.onend = () => {
                    console.log('✅ Voice synthesis test successful');
                    resolve();
                };
                testUtterance.onerror = (error) => {
                    console.error('❌ Voice synthesis test failed:', error);
                    reject(error);
                };
                
                this.synthesis.speak(testUtterance);
            });
        } catch (error) {
            console.error('❌ Voice synthesis test error:', error);
        }
    }

    updateVoiceStatus(status) {
        const statusElement = document.getElementById('mic-status');
        if (!statusElement) return;
        
        switch (status) {
            case 'ready':
                statusElement.className = 'status-indicator active';
                statusElement.title = 'Voice Ready';
                break;
            case 'unsupported':
                statusElement.className = 'status-indicator inactive';
                statusElement.title = 'Voice system not supported';
                break;
            case 'unavailable':
                statusElement.className = 'status-indicator inactive';
                statusElement.title = 'Voice Unavailable';
                break;
        }
    }

    
    setupEventListeners() {
        // Voice button
        this.voiceBtn.addEventListener('click', () => {
            if (this.state.isListening) {
                this.stopListening();
            } else {
                // Check if voice recognition is available
                if (!this.voiceRecognitionAvailable) {
                    this.addChatMessage('system', 'Voice recognition is unavailable. Please use text input to communicate with me.');
                    return;
                }
                this.startListening();
            }
        });

        // Text button
        this.textBtn.addEventListener('click', () => {
            this.toggleInputMode();
        });

        // Text input enter key
        this.textInput.addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                const text = this.textInput.value.trim();
                if (text) {
                    this.transcriptText.textContent = text;
                    this.textInput.value = '';
                    this.processUserInput(text);
                }
            }
        });

        // Chat input enter key
        this.chatInput.addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                this.sendChatMessage();
            }
        });

        // Send button
        this.sendBtn.addEventListener('click', () => {
            this.sendChatMessage();
        });

        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (event) => {
                this.switchTab(event.target.dataset.tab);
            });
        });

        // Mute button
        this.muteBtn.addEventListener('click', () => {
            this.toggleMute();
        });

        // Modal close
        this.modalClose.addEventListener('click', () => {
            this.hideError();
        });

        // Clear history
        this.clearHistoryBtn.addEventListener('click', () => {
            this.clearConversationHistory();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (event) => {
            if (event.code === 'Space' && event.target.tagName !== 'INPUT') {
                event.preventDefault();
                if (this.state.isListening) {
                    this.stopListening();
                } else {
                    this.startListening();
                }
            }
        });

        // Check network status
        window.addEventListener('online', () => {
            this.updateStatus('network', 'active');
        });

        window.addEventListener('offline', () => {
            this.updateStatus('network', 'inactive');
        });
    }

    startListening() {
        if (this.state.isSpeaking) {
            console.log('Cannot listen while speaking');
            return;
        }

        if (!this.recognition) {
            this.showError('Speech recognition not available');
            return;
        }

        try {
            this.recognition.start();
            
            // Set a timeout to stop listening if no speech is detected
            this.speechTimeout = setTimeout(() => {
                if (this.state.isListening) {
                    console.log('Speech timeout - no speech detected');
                    this.stopListening();
                    this.transcriptText.textContent = 'No speech detected. Please try again.';
                }
            }, 5000); // 5 second timeout
            
        } catch (error) {
            console.error('Error starting recognition:', error);
            this.showError('Failed to start speech recognition');
        }
    }

    stopListening() {
        // Clear the speech timeout
        if (this.speechTimeout) {
            clearTimeout(this.speechTimeout);
            this.speechTimeout = null;
        }
        
        if (this.recognition && this.state.isListening) {
            this.recognition.stop();
        }
        
        this.setState('idle');
        this.updateStatus('mic', 'inactive');
        this.voiceWaveform.classList.remove('active');
        this.voiceBtn.classList.remove('active');
        this.voiceBtn.querySelector('.btn-text').textContent = 'Start Listening';
    }

    async processUserInput(transcript) {
        try {
            this.setState('processing');
            this.updateStatus('ai', 'processing');
            
            // First, try the intent parser for smart command parsing
            console.log('🎯 Using intent parser for smart command parsing');
            const intentResult = await this.callIntentParser(transcript);
            
            if (intentResult.executed_results && intentResult.executed_results.length > 0) {
                console.log('✅ Intent parser found actions to execute');
                
                // Convert intent results to command format
                const commands = intentResult.executed_results.map(result => ({
                    action: result.action,
                    url: result.url,
                    description: result.description,
                    query: result.query,
                    app: result.app,
                    command: result.command,
                    message: result.message
                }));
                
                // Execute the parsed commands
                await this.executeCommands(commands);
                
                // Add feedback message
                const commandMessages = commands.map(cmd => cmd.description).join(' ');
                this.addChatMessage('system', `Executed: ${commandMessages}`);
                
                // Speak feedback if not muted
                if (!this.state.isMuted) {
                    await this.speak(`I've executed your request: ${commandMessages}`);
                }
                
                // If there's a chat response, also speak it
                const chatResponse = commands.find(cmd => cmd.action === 'chat' && cmd.message);
                if (chatResponse && chatResponse.message) {
                    this.addChatMessage('ai', chatResponse.message);
                    if (!this.state.isMuted) {
                        await this.speak(chatResponse.message);
                    }
                }
                
                return;
            }
            
            // Fallback to direct command parsing if intent parser doesn't find actions
            const directCommands = this.parseDirectCommands(transcript);
            if (directCommands.length > 0) {
                console.log('🎯 Executing direct commands without AI');
                await this.executeCommands(directCommands);
                
                // Add feedback message
                const commandMessages = directCommands.map(cmd => cmd.description).join(' ');
                this.addConversationItem('system', commandMessages);
                
                if (!this.state.isMuted) {
                    await this.speak(`Executed: ${commandMessages}`);
                }
                return;
            }
            
            // Fallback to regular AI call
            const response = await this.callAI(transcript);
            
            if (response.response) {
                // Speak the response only if not muted and not a fallback
                if (!this.state.isMuted && !response.fallback) {
                    await this.speak(response.response);
                }
                
                // Execute commands if any
                if (response.commands && response.commands.length > 0) {
                    await this.executeCommands(response.commands);
                }
            }
        } catch (error) {
            console.error('Error processing input:', error);
            
            // Handle quota errors specifically - still try to execute commands
            if (error.message.includes('quota')) {
                console.log('🔄 AI quota exceeded, trying direct command execution');
                const fallbackCommands = this.parseFallbackCommands(transcript);
                
                if (fallbackCommands.length > 0) {
                    await this.executeCommands(fallbackCommands);
                    const commandMessages = fallbackCommands.map(cmd => cmd.description).join(' ');
                    this.addChatMessage('system', `AI unavailable. Executed: ${commandMessages}`);
                    
                    if (!this.state.isMuted) {
                        await this.speak(`AI service is unavailable, but I executed your command: ${commandMessages}`);
                    }
                } else {
                    this.addChatMessage('system', 'AI service temporarily unavailable due to quota limits. You can still use basic commands like "open youtube" or "what time is it?".');
                }
            } else {
                this.showError('Failed to process your request. Please try again.');
            }
        } finally {
            this.setState('idle');
            this.updateStatus('ai', 'active');
        }
    }

    async callAI(message) {
        console.log('🤖 Calling AI with message:', message);
        
        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    message: message,
                    userId: 'default'
                }),
                signal: AbortSignal.timeout(10000) // 10 second timeout
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                
                // Check for specific quota error
                if (response.status === 429 || errorData.error?.includes('quota')) {
                    this.updateAIStatus('quota_exceeded');
                    throw new Error('API quota exceeded');
                }
                
                throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
            }

            const result = await response.json();
            console.log('✅ AI response received');
            this.updateAIStatus('connected');
            return result;
            
        } catch (error) {
            console.warn('⚠️ AI call failed:', error.message);
            
            // Update AI status based on error type
            if (error.message.includes('quota')) {
                this.updateAIStatus('quota_exceeded');
                // Don't use fallback for quota errors, show proper message
                throw new Error('AI service temporarily unavailable due to quota limits');
            } else {
                this.updateAIStatus('disconnected');
                // Only use fallback for connection errors
                return {
                    response: this.getFallbackResponse(message),
                    commands: this.parseFallbackCommands(message),
                    timestamp: new Date().toISOString(),
                    fallback: true
                };
            }
        }
    }

    async callIntentParser(message) {
        console.log('🎯 Calling intent parser for:', message);
        
        try {
            const response = await fetch('/api/intent', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    message: message
                }),
                signal: AbortSignal.timeout(8000) // 8 second timeout
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
            }

            const result = await response.json();
            console.log('✅ Intent parsed successfully:', result);
            return result;
            
        } catch (error) {
            console.warn('⚠️ Intent parser failed:', error.message);
            
            // Fallback to regular AI call if intent parser fails
            console.log('🔄 Falling back to regular AI call');
            return await this.callAI(message);
        }
    }

    updateAIStatus(status) {
        const statusElement = document.getElementById('ai-status');
        if (!statusElement) return;
        
        switch (status) {
            case 'connected':
                statusElement.className = 'status-indicator active';
                statusElement.title = 'AI Connected';
                break;
            case 'quota_exceeded':
                statusElement.className = 'status-indicator warning';
                statusElement.title = 'AI Quota Exceeded';
                break;
            case 'disconnected':
                statusElement.className = 'status-indicator inactive';
                statusElement.title = 'AI Disconnected';
                break;
        }
    }

    getFallbackResponse(message) {
        const lowerMessage = message.toLowerCase();
        
        // Enhanced pattern matching for common requests
        if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey')) {
            return "Hello! I'm your AI assistant. I'm currently in offline mode due to API quota limits, but I can still help you with basic commands and information.";
        }
        if (lowerMessage.includes('help')) {
            return "I'm here to help! In offline mode, I can:\n• Tell you the current time\n• Open websites (YouTube, Google, etc.)\n• Answer basic questions\n• Execute simple commands\n\nTry asking me to 'open youtube' or 'what time is it?'";
        }
        if (lowerMessage.includes('time')) {
            const now = new Date();
            return `The current time is ${now.toLocaleTimeString()} on ${now.toLocaleDateString()}.`;
        }
        if (lowerMessage.includes('date') || lowerMessage.includes('today')) {
            const now = new Date();
            return `Today is ${now.toLocaleDateString()}.`;
        }
        if (lowerMessage.includes('weather')) {
            return "I'd be happy to help with the weather, but I'm currently in offline mode. Please check a weather website like weather.com for the latest information.";
        }
        if (lowerMessage.includes('offline') || lowerMessage.includes('quota')) {
            return "I'm operating in offline mode because the OpenAI API quota has been exceeded. This is a temporary limitation. You can still use text chat and basic commands with me!";
        }
        if (lowerMessage.includes('who are you') || lowerMessage.includes('what are you')) {
            return "I'm your AI voice assistant! I'm designed to help you with tasks, answer questions, and provide information. Currently I'm in offline mode, but I'm still functional!";
        }
        if (lowerMessage.includes('thank') || lowerMessage.includes('thanks')) {
            return "You're welcome! I'm happy to help even in offline mode. Is there anything else I can assist you with?";
        }
        
        // Default response with more helpful information
        return "I'm currently in offline mode due to API quota limits, but I'm still here to help! I can tell you the time, open websites, and answer basic questions. Try asking me 'what time is it?' or 'open youtube'.";
    }

    parseDirectCommands(message) {
        // This method parses commands that can be executed immediately without AI
        return this.parseFallbackCommands(message);
    }

    parseFallbackCommands(message) {
        const commands = [];
        const lowerMessage = message.toLowerCase();
        
        // Enhanced command parsing for offline mode
        if (lowerMessage.includes('open youtube') || lowerMessage.includes('youtube kholo')) {
            commands.push({
                action: 'open_website',
                url: 'https://youtube.com',
                description: 'Opening YouTube...'
            });
        }
        if (lowerMessage.includes('open google') || lowerMessage.includes('google kholo')) {
            commands.push({
                action: 'open_website',
                url: 'https://google.com',
                description: 'Opening Google...'
            });
        }
        if (lowerMessage.includes('open chatgpt') || lowerMessage.includes('chatgpt kholo')) {
            commands.push({
                action: 'open_website',
                url: 'https://chat.openai.com',
                description: 'Opening ChatGPT...'
            });
        }
        if (lowerMessage.includes('open facebook') || lowerMessage.includes('facebook kholo')) {
            commands.push({
                action: 'open_website',
                url: 'https://facebook.com',
                description: 'Opening Facebook...'
            });
        }
        if (lowerMessage.includes('open twitter') || lowerMessage.includes('twitter kholo')) {
            commands.push({
                action: 'open_website',
                url: 'https://twitter.com',
                description: 'Opening Twitter...'
            });
        }
        if (lowerMessage.includes('open github') || lowerMessage.includes('github kholo')) {
            commands.push({
                action: 'open_website',
                url: 'https://github.com',
                description: 'Opening GitHub...'
            });
        }
        if (lowerMessage.includes('open instagram') || lowerMessage.includes('instagram kholo')) {
            commands.push({
                action: 'open_website',
                url: 'https://instagram.com',
                description: 'Opening Instagram...'
            });
        }
        if (lowerMessage.includes('open linkedin') || lowerMessage.includes('linkedin kholo')) {
            commands.push({
                action: 'open_website',
                url: 'https://linkedin.com',
                description: 'Opening LinkedIn...'
            });
        }
        if (lowerMessage.includes('weather') || lowerMessage.includes('mausam')) {
            commands.push({
                action: 'open_website',
                url: 'https://weather.com',
                description: 'Opening weather website...'
            });
        }
        
        // Search commands
        if (lowerMessage.includes('search for') || lowerMessage.includes('dhundo') || lowerMessage.includes('find')) {
            const searchQuery = message.replace(/search for|dhundo|find/i, '').trim();
            if (searchQuery) {
                const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`;
                commands.push({
                    action: 'open_website',
                    url: searchUrl,
                    description: `Searching for ${searchQuery}...`
                });
            }
        }
        
        // Play commands
        if (lowerMessage.includes('play') || lowerMessage.includes('bajao') || lowerMessage.includes('song')) {
            const query = message.replace(/play|bajao|song/i, '').trim();
            const playUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query || 'music')}`;
            commands.push({
                action: 'open_website',
                url: playUrl,
                description: `Playing ${query || 'music'} on YouTube...`
            });
        }
        
        return commands;
    }

    async executeCommands(commands) {
        for (const command of commands) {
            try {
                this.addConversationItem('system', command.description);
                
                switch (command.action) {
                    case 'open_website':
                        window.open(command.url, '_blank');
                        break;
                    case 'search':
                        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(command.query)}`;
                        window.open(searchUrl, '_blank');
                        break;
                    case 'play':
                        const playUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(command.query)}`;
                        window.open(playUrl, '_blank');
                        break;
                    case 'weather':
                        // Open weather website
                        window.open('https://weather.com', '_blank');
                        break;
                    case 'time':
                        // Time is already displayed in UI
                        break;
                    default:
                        console.log('Unknown command:', command);
                }
                
                // Add delay between commands
                await this.delay(1000);
            } catch (error) {
                console.error('Error executing command:', command, error);
            }
        }
    }

    async speak(text) {
        console.log(`🎤 Starting speech: "${text}"`);
        
        // Check if speech synthesis is available
        if (!('speechSynthesis' in window)) {
            console.error('❌ Speech synthesis not supported in this browser');
            return false;
        }

        // Initialize synthesis if not already done
        if (!this.synthesis) {
            this.synthesis = window.speechSynthesis;
        }

        // Don't speak if muted
        if (this.state.isMuted) {
            console.log('🔇 Voice is muted, skipping speech');
            return false;
        }

        // Ensure we have a voice selected
        if (!this.currentVoice) {
            console.warn('⚠️ No voice selected, trying to select one...');
            await this.selectBestVoice();
            
            if (!this.currentVoice) {
                console.error('❌ No voice available for speech');
                return false;
            }
        }

        try {
            return new Promise((resolve, reject) => {
                // Cancel any previous speech
                this.synthesis.cancel();
                
                const utterance = new SpeechSynthesisUtterance(text);
                
                // Set voice and properties
                utterance.voice = this.currentVoice;
                utterance.rate = 0.9; // Natural speaking rate
                utterance.pitch = 1.0; // Natural pitch
                utterance.volume = 0.8; // Comfortable volume
                
                console.log(`🔊 Speaking with voice: ${this.currentVoice.name} (${this.currentVoice.lang})`);
                console.log(`📊 Settings: Rate=${utterance.rate}, Pitch=${utterance.pitch}, Volume=${utterance.volume}`);
                
                // Event handlers
                utterance.onstart = () => {
                    console.log('🎤 Speech started');
                    this.setState('speaking');
                    this.updateStatus('ai', 'active');
                };
                
                utterance.onend = () => {
                    console.log('✅ Speech completed');
                    this.setState('idle');
                    this.updateStatus('ai', 'active');
                    resolve(true);
                };
                
                utterance.onerror = (event) => {
                    console.error('❌ Speech error:', event.error);
                    this.setState('idle');
                    this.updateStatus('ai', 'active');
                    reject(event.error);
                };
                
                utterance.onpause = () => {
                    console.log('⏸️ Speech paused');
                };
                
                utterance.onresume = () => {
                    console.log('▶️ Speech resumed');
                };
                
                // Start speaking
                this.synthesis.speak(utterance);
            });
        } catch (error) {
            console.error('❌ Speech synthesis failed:', error);
            return false;
        }
    }

    toggleInputMode() {
        const isTextMode = this.textInput.style.display !== 'none';
        
        if (isTextMode) {
            // Switch to voice mode
            this.textInput.style.display = 'none';
            this.transcriptText.style.display = 'block';
            this.voiceBtn.style.display = 'flex';
            this.textBtn.classList.remove('active');
            this.textBtn.querySelector('.btn-text').textContent = 'Type Message';
        } else {
            // Switch to text mode
            this.textInput.style.display = 'block';
            this.transcriptText.style.display = 'none';
            this.voiceBtn.style.display = 'none';
            this.textBtn.classList.add('active');
            this.textBtn.querySelector('.btn-text').textContent = 'Voice Input';
            this.textInput.focus();
        }
    }

    async sendChatMessage() {
        const message = this.chatInput.value.trim();
        if (!message) return;

        // Add user message to chat
        this.addChatMessage('user', message);
        this.chatInput.value = '';

        try {
            // First, try the intent parser for smart command parsing
            console.log('🎯 Using intent parser for smart command parsing');
            const intentResult = await this.callIntentParser(message);
            
            if (intentResult.executed_results && intentResult.executed_results.length > 0) {
                console.log('✅ Intent parser found actions to execute');
                
                // Convert intent results to command format
                const commands = intentResult.executed_results.map(result => ({
                    action: result.action,
                    url: result.url,
                    description: result.description,
                    query: result.query,
                    app: result.app,
                    command: result.command,
                    message: result.message
                }));
                
                // Execute the parsed commands
                await this.executeCommands(commands);
                
                // Add feedback message
                const commandMessages = commands.map(cmd => cmd.description).join(' ');
                this.addChatMessage('system', `Executed: ${commandMessages}`);
                
                // Speak feedback if not muted
                if (!this.state.isMuted) {
                    await this.speak(`I've executed your request: ${commandMessages}`);
                }
                
                // If there's a chat response, also speak it
                const chatResponse = commands.find(cmd => cmd.action === 'chat' && cmd.message);
                if (chatResponse && chatResponse.message) {
                    this.addChatMessage('ai', chatResponse.message);
                    if (!this.state.isMuted) {
                        await this.speak(chatResponse.message);
                    }
                }
                
                return;
            }
            
            // Fallback to direct command parsing if intent parser doesn't find actions
            const directCommands = this.parseDirectCommands(message);
            if (directCommands.length > 0) {
                console.log('🎯 Executing direct commands without AI');
                await this.executeCommands(directCommands);
                
                // Add feedback message
                const commandMessages = directCommands.map(cmd => cmd.description).join(' ');
                this.addChatMessage('system', `Executed: ${commandMessages}`);
                
                if (!this.state.isMuted) {
                    await this.speak(`Executed: ${commandMessages}`);
                }
                return;
            }
            
            // Get AI response
            const response = await this.callAI(message);
            
            if (response.response) {
                // Add AI response to chat
                this.addChatMessage('ai', response.response);
                
                // Execute commands if any
                if (response.commands && response.commands.length > 0) {
                    await this.executeCommands(response.commands);
                }
                
                // Speak the response only if not muted and not a fallback
                if (!this.state.isMuted && !response.fallback) {
                    await this.speak(response.response);
                }
            }
        } catch (error) {
            console.error('Error sending chat message:', error);
            
            // Handle quota errors specifically - still try to execute commands
            if (error.message.includes('quota')) {
                console.log('🔄 AI quota exceeded, trying direct command execution');
                const fallbackCommands = this.parseFallbackCommands(message);
                
                if (fallbackCommands.length > 0) {
                    await this.executeCommands(fallbackCommands);
                    const commandMessages = fallbackCommands.map(cmd => cmd.description).join(' ');
                    this.addChatMessage('system', `AI unavailable. Executed: ${commandMessages}`);
                    
                    if (!this.state.isMuted) {
                        await this.speak(`AI service is unavailable, but I executed your command: ${commandMessages}`);
                    }
                } else {
                    this.addChatMessage('ai', 'AI service temporarily unavailable due to quota limits. You can still use basic commands like "open youtube" or "what time is it?".');
                }
            } else {
                this.addChatMessage('ai', 'Sorry, I encountered an error. Please try again.');
            }
        }
    }

    addChatMessage(type, content) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `chat-message ${type}-message`;
        
        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.textContent = type === 'user' ? '👤' : '🤖';
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        
        const messageText = document.createElement('div');
        messageText.className = 'message-text';
        messageText.textContent = content;
        
        const messageTime = document.createElement('div');
        messageTime.className = 'message-time';
        messageTime.textContent = new Date().toLocaleTimeString();
        
        messageContent.appendChild(messageText);
        messageContent.appendChild(messageTime);
        
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(messageContent);
        
        this.chatMessages.appendChild(messageDiv);
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        
        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}-tab`).classList.add('active');
    }

    toggleMute() {
        this.state.isMuted = !this.state.isMuted;
        
        if (this.state.isMuted) {
            this.synthesis.cancel();
            this.muteBtn.querySelector('.btn-icon').textContent = '🔊';
            this.muteBtn.querySelector('.btn-text').textContent = 'Unmute';
            this.muteBtn.classList.add('active');
        } else {
            this.muteBtn.querySelector('.btn-icon').textContent = '🔇';
            this.muteBtn.querySelector('.btn-text').textContent = 'Mute';
            this.muteBtn.classList.remove('active');
        }
    }

    setState(newState) {
        const validStates = ['initializing', 'idle', 'listening', 'processing', 'speaking'];
        
        if (!validStates.includes(newState)) {
            console.warn('⚠️ Invalid state:', newState);
            newState = 'idle';
        }
        
        this.state.isListening = newState === 'listening';
        this.state.isProcessing = newState === 'processing';
        this.state.isSpeaking = newState === 'speaking';
        
        if (this.assistantState) {
            this.assistantState.textContent = newState.charAt(0).toUpperCase() + newState.slice(1);
        }
        
        console.log(`🔄 State changed to: ${newState}`);
        
        // Update avatar animation based on state
        this.updateAvatarAnimation(newState);
    }

    updateAvatarAnimation(state) {
        const avatar = this.aiAvatar;
        
        // Remove all state classes
        avatar.classList.remove('listening', 'processing', 'speaking');
        
        // Add current state class
        if (state !== 'idle') {
            avatar.classList.add(state);
        }
    }

    updateStatus(type, status) {
        const statusElement = {
            mic: this.micStatus,
            ai: this.aiStatus,
            network: this.networkStatus
        }[type];
        
        if (statusElement) {
            statusElement.classList.remove('active', 'inactive', 'processing');
            statusElement.classList.add(status);
        }
    }

    addConversationItem(type, content) {
        const item = document.createElement('div');
        item.className = `history-item ${type}-message`;
        
        const time = document.createElement('div');
        time.className = 'history-time';
        time.textContent = type === 'system' ? 'System' : new Date().toLocaleTimeString();
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'history-content';
        contentDiv.textContent = content;
        
        item.appendChild(time);
        item.appendChild(contentDiv);
        
        this.conversationHistory.appendChild(item);
        this.conversationHistory.scrollTop = this.conversationHistory.scrollHeight;
        
        this.state.conversationCount++;
    }

    async clearConversationHistory() {
        try {
            await fetch('/api/memory/default', { method: 'DELETE' });
            this.conversationHistory.innerHTML = '';
            this.addConversationItem('system', 'Conversation history cleared');
            this.state.conversationCount = 0;
        } catch (error) {
            console.error('Error clearing history:', error);
            this.showError('Failed to clear conversation history');
        }
    }

    startClock() {
        const updateTime = () => {
            const now = new Date();
            this.currentTime.textContent = now.toLocaleTimeString();
        };
        
        updateTime();
        setInterval(updateTime, 1000);
    }

    showError(message) {
        this.errorMessage.textContent = message;
        this.errorModal.classList.add('active');
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            this.hideError();
        }, 5000);
    }

    hideError() {
        this.errorModal.classList.remove('active');
    }

    hideLoading() {
        if (this.loadingOverlay) {
            this.loadingOverlay.classList.add('hidden');
            console.log('Loading overlay hidden');
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 DOM loaded, starting AI Voice Assistant initialization...');
    
    let initializationStarted = false;
    
    const startInitialization = () => {
        if (initializationStarted) {
            console.log('⚠️ Initialization already started');
            return;
        }
        initializationStarted = true;
        
        try {
            new AIVoiceAssistant();
        } catch (error) {
            console.error('❌ Critical initialization error:', error);
            // Force hide loading screen even if initialization fails
            const loadingOverlay = document.getElementById('loading-overlay');
            if (loadingOverlay) {
                loadingOverlay.classList.add('hidden');
            }
            // Show error message
            const errorText = document.getElementById('loading-text');
            if (errorText) {
                errorText.textContent = 'Initialization failed. Refresh the page to try again.';
            }
        }
    };
    
    // Try health check first, but don't wait for it
    fetch('/api/health')
        .then(response => response.json())
        .then(data => {
            console.log('✅ Server health check passed:', data);
            startInitialization();
        })
        .catch(error => {
            console.warn('⚠️ Server health check failed:', error.message);
            console.log('🔄 Initializing without health check...');
            startInitialization();
        });
    
    // Force initialization after 2 seconds regardless of health check
    setTimeout(() => {
        if (!initializationStarted) {
            console.log('⏰ Forcing initialization due to timeout...');
            startInitialization();
        }
    }, 2000);
    
    // Force hide loading screen after 5 seconds no matter what
    setTimeout(() => {
        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay && !loadingOverlay.classList.contains('hidden')) {
            console.log('⚠️ Force hiding loading screen after timeout');
            loadingOverlay.classList.add('hidden');
        }
    }, 5000);
});

// Add CSS animations for different states
const style = document.createElement('style');
style.textContent = `
    .ai-avatar.listening .avatar-eyes .eye {
        animation: eye-blink 0.5s infinite;
    }
    
    .ai-avatar.speaking .avatar-mouth {
        animation: mouth-speak 0.3s infinite alternate;
    }
    
    .ai-avatar.processing .avatar-glow {
        animation: glow-pulse 0.5s infinite;
    }
    
    @keyframes mouth-speak {
        0% { height: 20px; }
        100% { height: 30px; }
    }
`;
document.head.appendChild(style);
