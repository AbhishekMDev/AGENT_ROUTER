/**
 * Logo Service - Centralized logo URL management for AI model providers
 * Handles logo CDN URLs, fallbacks, and provider mappings
 */

class LogoService {
    constructor() {
        this.logoCdnMap = {};
        this.providerAliases = {};
        this.fallbackLogo = 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/openai.svg';
        this.initialized = false;
    }

    /**
     * Initialize the logo service by loading from models.json
     */
    async initialize() {
        if (this.initialized) return Promise.resolve();

        try {
            const response = await fetch('model/models.json');
            const data = await response.json();
            this.loadLogosFromData(data);
            this.initialized = true;
            console.log('Logo service initialized successfully with', Object.keys(this.logoCdnMap).length, 'providers');
            return Promise.resolve();
        } catch (error) {
            console.error('Error loading logos from models.json:', error);
            this.loadDefaultLogos();
            this.initialized = true;
            console.log('Logo service initialized with default logos');
            return Promise.resolve();
        }
    }

    /**
     * Load logo CDN URLs from the JSON data structure
     */
    loadLogosFromData(data) {
        Object.entries(data).forEach(([category, value]) => {
            if (value.logo_cdn) {
                this.logoCdnMap = { ...this.logoCdnMap, ...value.logo_cdn };
            }
        });

        // Set up provider aliases for better matching
        this.setupProviderAliases();
    }

    /**
     * Load default logos as fallback
     */
    loadDefaultLogos() {
        this.logoCdnMap = {
            'OpenAI': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/openai.svg',
            'Google': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/google.svg',
            'Gemini': 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/gemini.svg',
            'Anthropic': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/anthropic.svg',
            'Meta': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/meta.svg',
            'Hugging Face': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/huggingface.svg',
            'DeepSeek': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/deepseek.svg',
            'Microsoft': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/microsoft.svg',
            'Baidu': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/baidu.svg',
            'Alibaba': 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/alibaba.svg',
            'Qwen': 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/alibaba.svg',
            'Chinese': 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/alibaba.svg',
            'Tencent': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/tencent.svg',
            'Huawei': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/huawei.svg',
            'Mistral': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/mistralai.svg',
            'Stability AI': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/stability.svg',
            'Midjourney': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/midjourney.svg',
            'Mozilla': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/mozilla.svg',
            // Chinese AI providers - using generic tech logos as fallbacks since many don't have Simple Icons
            'Zhipu AI': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/zhipuai.svg',
            'Moonshot AI': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/rocket.svg',
            'Baichuan AI': 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/baichuan.svg',
            'iFlytek': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/iflytek.svg',
            '01.AI': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/zero.svg',
            'MiniMax': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/minimax.svg',
            'StepFun': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/step.svg',
            'Tsinghua': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/tsinghuauniversity.svg',
            'Shanghai AI Lab': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/shanghai.svg',
            'Chinese AI': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/china.svg',
            'OpenChat': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/opensourceinitiative.svg',
            'TinyLlama': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/meta.svg',
            'Various': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/opensourceinitiative.svg',
            'AI Provider': 'https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/artificialintelligence.svg'
        };

        this.setupProviderAliases();
    }

    /**
     * Setup provider name aliases for better logo matching
     */
    setupProviderAliases() {
        this.providerAliases = {
            'OpenAI': ['openai', 'gpt', 'dall', 'whisper'],
            'Google': ['google', 'palm', 'imagen', 'wavenet', 'vall-e', 'wav2vec', 'hubert', 'tacotron', 'fastspeech'],
            'Gemini': ['gemini'],
            'Anthropic': ['anthropic', 'claude'],
            'Meta': ['meta', 'llama', 'facebook'],
            'Hugging Face': ['hugging face', 'huggingface', 'starcoder', 'bigcode'],
            'DeepSeek': ['deepseek'],
            'Microsoft': ['microsoft', 'azure'],
            'Baidu': ['baidu', 'ernie'],
            'Alibaba': ['alibaba', 'qwen', 'qwen-math', 'tongyi', 'qwen', 'aliyun', 'chinese'],
            'Tencent': ['tencent', 'hunyuan'],
            'Huawei': ['huawei', 'pangu'],
            'Mistral': ['mistral', 'mixtral'],
            'Stability AI': ['stability', 'stable diffusion'],
            'Midjourney': ['midjourney'],
            'Mozilla': ['mozilla', 'deepspeech'],
            'Zhipu AI': ['zhipu', 'glm', 'chatglm'],
            'Moonshot AI': ['moonshot', 'kimi'],
            'Baichuan AI': ['baichuan'],
            'iFlytek': ['iflytek', 'xinghuo', 'spark'],
            '01.AI': ['01.ai', 'yi'],
            'MiniMax': ['minimax'],
            'StepFun': ['stepfun', 'step'],
            'Tsinghua': ['tsinghua', 'cpm'],
            'Shanghai AI Lab': ['shanghai ai lab', 'internlm'],
            'Chinese AI': ['chinese ai', 'chinese'],
            'OpenChat': ['openchat'],
            'TinyLlama': ['tinyllama'],
            'InclusionAI': ['inclusionai', 'ling'],
            'Z.ai': ['z.ai', 'glm'],
            'Amazon': ['amazon', 'nova'],
            'MoonshotAI': ['moonshotai', 'kimi'],
            'Inception': ['inception', 'mercury'],
            'TheDrummer': ['thedrummer', 'skyfall', 'unslopnemo'],
            'NousResearch': ['nousresearch', 'hermes'],
            'Liquid': ['liquid', 'lfm'],
            'Arcee AI': ['arcee ai', 'arcee', 'maestro', 'virtuoso'],
            'OpenRouter': ['openrouter', 'elephant']
        };
    }

    /**
     * Get logo URL for a provider
     * @param {string} provider - Provider name
     * @returns {string} Logo URL
     */
    getLogoUrl(provider) {
        if (!provider) {
            console.warn('No provider specified, using fallback logo');
            return this.fallbackLogo;
        }

        // Direct match
        if (this.logoCdnMap[provider]) {
            console.log(`Direct match for ${provider}: ${this.logoCdnMap[provider]}`);
            return this.logoCdnMap[provider];
        }

        // Case-insensitive match
        const lowerProvider = provider.toLowerCase();
        for (const [key, url] of Object.entries(this.logoCdnMap)) {
            if (key.toLowerCase() === lowerProvider) {
                console.log(`Case-insensitive match for ${provider} -> ${key}: ${url}`);
                return url;
            }
        }

        // Alias match
        for (const [logoProvider, aliases] of Object.entries(this.providerAliases)) {
            if (aliases.some(alias => lowerProvider.includes(alias))) {
                console.log(`Alias match for ${provider} -> ${logoProvider}: ${this.logoCdnMap[logoProvider] || this.fallbackLogo}`);
                return this.logoCdnMap[logoProvider] || this.fallbackLogo;
            }
        }

        console.warn(`No logo found for ${provider}, using fallback`);
        return this.fallbackLogo;
    }

    /**
     * Get logo URL based on model name by inferring the provider
     * @param {string} modelName - Model name
     * @returns {string} Logo URL
     */
    getLogoUrlByModelName(modelName) {
        if (!modelName) return this.fallbackLogo;

        const lowerName = modelName.toLowerCase();

        // Check aliases to determine provider
        for (const [provider, aliases] of Object.entries(this.providerAliases)) {
            if (aliases.some(alias => lowerName.includes(alias))) {
                return this.getLogoUrl(provider);
            }
        }

        return this.fallbackLogo;
    }

    /**
     * Get logo URL with enhanced service features
     * @param {string} identifier - Provider name or model name
     * @param {Object} options - Additional options
     * @returns {Promise<Object>} Logo service response
     */
    async getLogoService(identifier, options = {}) {
        const { 
            fallback = true, 
            cache = true, 
            size = null,
            format = 'svg' 
        } = options;

        try {
            // Initialize if not already done
            if (!this.initialized) {
                await this.initialize();
            }

            let logoUrl;
            let provider;
            let source;

            // Try provider name first
            if (this.hasLogo(identifier)) {
                logoUrl = this.getLogoUrl(identifier);
                provider = identifier;
                source = 'provider';
            } else {
                // Try model name inference
                logoUrl = this.getLogoUrlByModelName(identifier);
                provider = this.inferProvider(identifier);
                source = 'inferred';
            }

            // Apply size/format modifications if specified
            if (size || format !== 'svg') {
                logoUrl = this.modifyLogoUrl(logoUrl, { size, format });
            }

            return {
                success: true,
                logoUrl,
                provider,
                source,
                identifier,
                options,
                fallback: logoUrl === this.fallbackLogo
            };

        } catch (error) {
            if (fallback) {
                return {
                    success: false,
                    logoUrl: this.fallbackLogo,
                    provider: 'OpenAI',
                    source: 'fallback',
                    identifier,
                    options,
                    error: error.message,
                    fallback: true
                };
            }
            throw error;
        }
    }

    /**
     * Infer provider from model name
     * @param {string} modelName - Model name
     * @returns {string|null} Provider name
     */
    inferProvider(modelName) {
        if (!modelName) return null;

        const lowerName = modelName.toLowerCase();
        
        for (const [provider, aliases] of Object.entries(this.providerAliases)) {
            if (aliases.some(alias => lowerName.includes(alias))) {
                return provider;
            }
        }
        
        return null;
    }

    /**
     * Modify logo URL with size/format parameters
     * @param {string} logoUrl - Original logo URL
     * @param {Object} params - Modification parameters
     * @returns {string} Modified logo URL
     */
    modifyLogoUrl(logoUrl, { size, format }) {
        let modifiedUrl = logoUrl;
        
        // For simple-icons CDN, we can add size parameters
        if (logoUrl.includes('simple-icons') && size) {
            modifiedUrl = logoUrl.replace('.svg', `_${size}.svg`);
        }
        
        // Format conversion (placeholder for future implementation)
        if (format !== 'svg') {
            console.warn(`Format conversion to ${format} not yet implemented`);
        }
        
        return modifiedUrl;
    }

    /**
     * Batch get logos for multiple identifiers
     * @param {string[]} identifiers - Array of provider/model names
     * @param {Object} options - Options for each request
     * @returns {Promise<Object[]>} Array of logo service responses
     */
    async batchGetLogos(identifiers, options = {}) {
        const results = await Promise.allSettled(
            identifiers.map(id => this.getLogoService(id, options))
        );

        return results.map((result, index) => ({
            identifier: identifiers[index],
            success: result.status === 'fulfilled',
            ...(result.status === 'fulfilled' ? result.value : { 
                error: result.reason.message,
                logoUrl: this.fallbackLogo 
            })
        }));
    }

    /**
     * Add or update a logo URL for a provider
     * @param {string} provider - Provider name
     * @param {string} logoUrl - Logo URL
     */
    setLogoUrl(provider, logoUrl) {
        this.logoCdnMap[provider] = logoUrl;
    }

    /**
     * Get all available logo mappings
     * @returns {Object} Logo CDN map
     */
    getAllLogos() {
        return { ...this.logoCdnMap };
    }

    /**
     * Get list of all providers with logos
     * @returns {string[]} Array of provider names
     */
    getProviders() {
        return Object.keys(this.logoCdnMap);
    }

    /**
     * Check if a logo exists for a provider
     * @param {string} provider - Provider name
     * @returns {boolean}
     */
    hasLogo(provider) {
        return !!this.logoCdnMap[provider];
    }
}

// Create global instance
const logoService = new LogoService();

// Auto-initialize when script loads
logoService.initialize();
