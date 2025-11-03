# Hugging Face SDK Usage Guide

## Quick Start

### 1. Set Environment Variables
```bash
# In your .env.local file
HUGGINGFACE_API_KEY=hf_xxxxxxxxxxxxxxxxxxxx
HUGGINGFACE_MODEL=codellama/CodeLlama-7b-Instruct-hf
```

### 2. Get API Key
1. Go to https://huggingface.co/settings/tokens
2. Create a new token with "Read" access
3. Copy and paste into `.env.local`

## Recommended Models for Assessment Grading

### Code-Oriented Models (Recommended)
1. **CodeLlama-7b-Instruct-hf** (Default)
   - Best for: Technical assessments, code-related questions
   - Size: 7B parameters
   - Speed: Fast
   - Quality: High for code understanding

2. **bigcode/starcoder2-7b**
   - Best for: Pure coding assessments
   - Size: 7B parameters
   - Speed: Fast
   - Quality: Excellent for code

3. **codellama/CodeLlama-13b-Instruct-hf**
   - Best for: Complex technical scenarios
   - Size: 13B parameters
   - Speed: Medium
   - Quality: Very high

### General-Purpose Models
1. **meta-llama/Llama-3.2-3B-Instruct**
   - Best for: Non-technical assessments
   - Size: 3B parameters
   - Speed: Very fast
   - Quality: Good for general knowledge

2. **meta-llama/Llama-3.2-8B-Instruct**
   - Best for: Mixed assessments
   - Size: 8B parameters
   - Speed: Medium
   - Quality: Excellent

## How It Works

### 1. Grading Flow
```
User submits assessment
  ↓
API: /api/submissions/[id]/submit
  ↓
gradingService.gradeSubmission()
  ↓
For each short/scenario question:
  ↓
aiEvaluator.gradeResponse() → HF SDK textGeneration()
  ↓
aiEvaluator.checkForToxicity() → HF SDK textClassification()
  ↓
Calculate final score with adjustments
  ↓
Save results to database
```

### 2. AI Grading Components

**Input:**
- Question prompt
- Question type (short/scenario)
- Rubric (keywords, must-include items, misconceptions)
- Max score
- Student answer

**Process:**
- Creates structured grading prompt
- Calls HF Inference API via SDK
- Parses JSON response
- Validates score range
- Checks for toxicity/PII

**Output:**
```typescript
{
  correctness: 'Correct' | 'Partially Correct' | 'Incorrect',
  score: number, // 0 to maxScore
  rationale: string, // Explanation
  suggestions: string[], // Improvement tips
  flaggedIssues: string[] // PII/toxicity flags
}
```

## Switching Models

### Method 1: Environment Variable
Change in `.env.local`:
```bash
HUGGINGFACE_MODEL=bigcode/starcoder2-7b
```

Restart your server:
```bash
npm run dev
```

### Method 2: Runtime (Not Recommended)
Models are loaded at module initialization, so runtime switching requires app restart.

## Model Performance Comparison

| Model | Speed | Quality | Code Focus | Cost |
|-------|-------|---------|-----------|------|
| CodeLlama-7b | ⚡⚡⚡ | ⭐⭐⭐⭐ | ✅✅✅ | 💰 |
| CodeLlama-13b | ⚡⚡ | ⭐⭐⭐⭐⭐ | ✅✅✅ | 💰💰 |
| StarCoder2-7b | ⚡⚡⚡ | ⭐⭐⭐⭐ | ✅✅✅✅ | 💰 |
| Llama-3.2-3B | ⚡⚡⚡⚡ | ⭐⭐⭐ | ✅ | 💰 |
| Llama-3.2-8B | ⚡⚡ | ⭐⭐⭐⭐⭐ | ✅✅ | 💰💰 |

## Error Handling

### Fallback Grading
If HF API fails, the system automatically uses fallback scoring:
- 50% score for any non-empty answer
- Additional 30% for keyword matches
- No rationale or suggestions (generic message)

### Toxicity Check Failures
If toxicity check fails:
- Returns empty array (no flags)
- Grading continues normally
- Logged for debugging

### API Rate Limits
- Free tier: ~1000 requests/day
- Pro tier: Higher limits
- Consider implementing caching for production

## Troubleshooting

### Issue: "API Error" in logs
**Solution:** Check API key validity and model access permissions

### Issue: Slow grading
**Solution:** Switch to smaller model (3B/7B instead of 13B)

### Issue: Low-quality feedback
**Solution:** Switch to larger model or code-specialized model

### Issue: Rate limit exceeded
**Solution:** Upgrade HF tier or implement request caching

## Monitoring

### Check Grading Quality
```bash
# Run test grading script
npm run seed
# Submit assessment via UI
node scripts/test-grading.ts
```

### View Logs
```bash
# Check console for grading details
npm run dev
# Submit an assessment
# Watch for:
# - "AI grading error:" (failures)
# - "Grading completed:" (success)
# - Score breakdown per question
```

## Cost Optimization

1. **Cache Common Prompts**
   - Store frequently asked questions
   - Reuse AI responses for identical answers

2. **Batch Requests**
   - Current: Sequential per question
   - Optimize: Parallel requests with Promise.all()

3. **Use Smaller Models**
   - 3B/7B models for simple questions
   - 13B+ for complex scenarios only

4. **Implement Quotas**
   - Limit grading requests per user
   - Queue requests during high traffic

## Advanced Configuration

### Custom Grading Prompts
Edit `src/lib/aiEvaluator.ts` → `createGradingPrompt()`:
```typescript
function createGradingPrompt(question, answer) {
  // Customize prompt format here
  return `Your custom prompt with ${question.prompt} and ${answer}`
}
```

### Adjust Temperature
In `src/lib/aiEvaluator.ts` → `gradeResponse()`:
```typescript
parameters: {
  max_new_tokens: 500,
  temperature: 0.1, // 0.0 = deterministic, 1.0 = creative
  return_full_text: false,
}
```

### Custom Toxicity Threshold
In `src/lib/aiEvaluator.ts` → `checkForToxicity()`:
```typescript
if (result.score > 0.5) { // Change threshold here (0.0-1.0)
  flaggedIssues.push(result.label)
}
```

## Support

- HF Documentation: https://huggingface.co/docs/huggingface.js
- Models Hub: https://huggingface.co/models
- Community: https://discuss.huggingface.co/

## Migration Notes

- Previous axios implementation has been fully replaced
- All existing API routes work without modification
- Backward compatible with existing database structure
- Fallback logic preserved for reliability

