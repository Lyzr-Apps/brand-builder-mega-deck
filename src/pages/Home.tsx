import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'

// Agent IDs
const COMPANY_ANALYZER_AGENT_ID = "697a04a3a5d355f8aa48b9cb"
const QUESTION_GENERATOR_AGENT_ID = "697a04b888953e3309db36c2"

// TypeScript interfaces from ACTUAL response schemas
interface CompanyAnalyzerResult {
  messaging_points: string[]
  value_propositions: string[]
  target_audience: string
  key_features: string[]
  unique_selling_points: string[]
  analysis_summary: string
}

interface Question {
  question_id: string
  question_text: string
  category: string
  importance: string
  suggested_answer_format: string
}

interface QuestionGeneratorResult {
  questions: Question[]
  total_questions: number
  rationale: string
}

interface PersonaConfig {
  name: string
  role: string
  tone: string
}

interface CompanyDetails {
  name: string
  industry: string
  description: string
  mission: string
}

interface ProductInfo {
  name: string
  features: string
  benefits: string
  target_audience: string
}

// Sub-components defined outside Home to prevent re-creation
function HeaderSection() {
  return (
    <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white py-8 px-6 mb-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">Company Video Script Generator</h1>
        <p className="text-blue-100">
          Generate personalized video scripts powered by AI analysis
        </p>
      </div>
    </div>
  )
}

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Button
      onClick={handleCopy}
      variant="outline"
      size="sm"
      className="gap-2"
    >
      {copied ? (
        <>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          Copied!
        </>
      ) : (
        <>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          {label || 'Copy'}
        </>
      )}
    </Button>
  )
}

export default function Home() {
  // Form state with auto-save to localStorage
  const [companyDetails, setCompanyDetails] = useState<CompanyDetails>(() => {
    const saved = localStorage.getItem('companyDetails')
    return saved ? JSON.parse(saved) : { name: '', industry: '', description: '', mission: '' }
  })

  const [productInfo, setProductInfo] = useState<ProductInfo>(() => {
    const saved = localStorage.getItem('productInfo')
    return saved ? JSON.parse(saved) : { name: '', features: '', benefits: '', target_audience: '' }
  })

  // Analysis state
  const [analyzing, setAnalyzing] = useState(false)
  const [analysisResponse, setAnalysisResponse] = useState<CompanyAnalyzerResult | null>(null)
  const [questionsResponse, setQuestionsResponse] = useState<QuestionGeneratorResult | null>(null)
  const [analysisError, setAnalysisError] = useState<string | null>(null)

  // Questions state
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [personas, setPersonas] = useState<PersonaConfig[]>([
    { name: '', role: '', tone: '' }
  ])

  // Script generation state
  const [generatingScripts, setGeneratingScripts] = useState(false)
  const [scriptsResponse, setScriptsResponse] = useState<any>(null)
  const [scriptsError, setScriptsError] = useState<string | null>(null)

  // Auto-save to localStorage
  useEffect(() => {
    localStorage.setItem('companyDetails', JSON.stringify(companyDetails))
  }, [companyDetails])

  useEffect(() => {
    localStorage.setItem('productInfo', JSON.stringify(productInfo))
  }, [productInfo])

  const handleAnalyzeAndGenerateQuestions = async () => {
    setAnalyzing(true)
    setAnalysisError(null)
    setAnalysisResponse(null)
    setQuestionsResponse(null)

    try {
      // Build analysis prompt
      const analysisPrompt = `Analyze the following company and product information:

Company Name: ${companyDetails.name}
Industry: ${companyDetails.industry}
Description: ${companyDetails.description}
Mission/Values: ${companyDetails.mission}

Product Name: ${productInfo.name}
Features: ${productInfo.features}
Benefits: ${productInfo.benefits}
Target Audience: ${productInfo.target_audience}

Please provide a comprehensive analysis including messaging points, value propositions, key features, unique selling points, and an analysis summary.`

      const questionsPrompt = `Based on this company and product information:

Company: ${companyDetails.name} (${companyDetails.industry})
Product: ${productInfo.name}

Generate follow-up questions to gather additional brand and content information for creating effective video scripts.`

      // Call both agents in parallel
      const [analysisResult, questionsResult] = await Promise.all([
        callAIAgent(analysisPrompt, COMPANY_ANALYZER_AGENT_ID),
        callAIAgent(questionsPrompt, QUESTION_GENERATOR_AGENT_ID)
      ])

      // Process analysis response
      if (analysisResult.success && analysisResult.response.status === 'success') {
        setAnalysisResponse(analysisResult.response.result as CompanyAnalyzerResult)
      } else {
        setAnalysisError(analysisResult.error || 'Analysis failed')
      }

      // Process questions response
      if (questionsResult.success && questionsResult.response.status === 'success') {
        setQuestionsResponse(questionsResult.response.result as QuestionGeneratorResult)
        // Initialize answers object
        const initialAnswers: Record<string, string> = {}
        const questions = questionsResult.response.result as QuestionGeneratorResult
        questions.questions.forEach(q => {
          initialAnswers[q.question_id] = ''
        })
        setAnswers(initialAnswers)
      } else {
        setAnalysisError(questionsResult.error || 'Question generation failed')
      }

    } catch (error) {
      setAnalysisError('Network error occurred')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleGenerateScripts = async () => {
    setGeneratingScripts(true)
    setScriptsError(null)
    setScriptsResponse(null)

    try {
      // Build comprehensive prompt with all context
      const scriptPrompt = `Generate personalized video scripts based on the following information:

COMPANY INFORMATION:
Company Name: ${companyDetails.name}
Industry: ${companyDetails.industry}
Description: ${companyDetails.description}
Mission/Values: ${companyDetails.mission}

PRODUCT INFORMATION:
Product Name: ${productInfo.name}
Features: ${productInfo.features}
Benefits: ${productInfo.benefits}
Target Audience: ${productInfo.target_audience}

ANALYSIS INSIGHTS:
${analysisResponse ? `
Messaging Points: ${analysisResponse.messaging_points.join(', ')}
Value Propositions: ${analysisResponse.value_propositions.join(', ')}
Key Features: ${analysisResponse.key_features.join(', ')}
USPs: ${analysisResponse.unique_selling_points.join(', ')}
Summary: ${analysisResponse.analysis_summary}
` : ''}

ADDITIONAL CONTEXT (from questions):
${Object.entries(answers).map(([qId, answer]) => {
  const question = questionsResponse?.questions.find(q => q.question_id === qId)
  return question ? `${question.question_text}\nAnswer: ${answer}` : ''
}).filter(Boolean).join('\n\n')}

PERSONAS TO CREATE SCRIPTS FOR:
${personas.map((p, i) => `
Persona ${i + 1}:
- Name: ${p.name}
- Role: ${p.role}
- Tone: ${p.tone}
`).join('\n')}

Please generate personalized video scripts for each persona, incorporating the analysis insights and context provided. Each script should be tailored to the persona's role and tone while highlighting the key messaging points and value propositions.`

      const result = await callAIAgent(scriptPrompt, COMPANY_ANALYZER_AGENT_ID)

      if (result.success && result.response.status === 'success') {
        setScriptsResponse(result.response.result)
      } else {
        setScriptsError(result.error || 'Script generation failed')
      }

    } catch (error) {
      setScriptsError('Network error occurred')
    } finally {
      setGeneratingScripts(false)
    }
  }

  const addPersona = () => {
    setPersonas([...personas, { name: '', role: '', tone: '' }])
  }

  const updatePersona = (index: number, field: keyof PersonaConfig, value: string) => {
    const updated = [...personas]
    updated[index][field] = value
    setPersonas(updated)
  }

  const removePersona = (index: number) => {
    if (personas.length > 1) {
      setPersonas(personas.filter((_, i) => i !== index))
    }
  }

  const canAnalyze = companyDetails.name && companyDetails.industry && productInfo.name
  const canGenerateScripts = analysisResponse && questionsResponse && personas.some(p => p.name && p.role)

  return (
    <div className="min-h-screen bg-slate-50">
      <HeaderSection />

      <div className="max-w-5xl mx-auto px-6 pb-12 space-y-8">
        {/* Company Details Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-blue-600">Company Details</CardTitle>
            <CardDescription>Enter your company information to get started</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="company-name">Company Name *</Label>
              <Input
                id="company-name"
                placeholder="e.g., Acme Corp"
                value={companyDetails.name}
                onChange={(e) => setCompanyDetails(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="industry">Industry *</Label>
              <Input
                id="industry"
                placeholder="e.g., SaaS, E-commerce, Healthcare"
                value={companyDetails.industry}
                onChange={(e) => setCompanyDetails(prev => ({ ...prev, industry: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="description">Company Description</Label>
              <Textarea
                id="description"
                placeholder="Brief description of your company..."
                value={companyDetails.description}
                onChange={(e) => setCompanyDetails(prev => ({ ...prev, description: e.target.value }))}
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="mission">Mission & Values</Label>
              <Textarea
                id="mission"
                placeholder="What drives your company? What values guide your work?"
                value={companyDetails.mission}
                onChange={(e) => setCompanyDetails(prev => ({ ...prev, mission: e.target.value }))}
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Product Info Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-blue-600">Product Information</CardTitle>
            <CardDescription>Describe the product or service to feature in the video</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="product-name">Product Name *</Label>
              <Input
                id="product-name"
                placeholder="e.g., Project Manager Pro"
                value={productInfo.name}
                onChange={(e) => setProductInfo(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="features">Key Features</Label>
              <Textarea
                id="features"
                placeholder="List the main features of your product..."
                value={productInfo.features}
                onChange={(e) => setProductInfo(prev => ({ ...prev, features: e.target.value }))}
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="benefits">Benefits</Label>
              <Textarea
                id="benefits"
                placeholder="How does your product help customers? What problems does it solve?"
                value={productInfo.benefits}
                onChange={(e) => setProductInfo(prev => ({ ...prev, benefits: e.target.value }))}
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="target-audience">Target Audience</Label>
              <Textarea
                id="target-audience"
                placeholder="Who is this product for? Describe your ideal customer..."
                value={productInfo.target_audience}
                onChange={(e) => setProductInfo(prev => ({ ...prev, target_audience: e.target.value }))}
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        {/* Analyze CTA */}
        <div className="text-center">
          <Button
            onClick={handleAnalyzeAndGenerateQuestions}
            disabled={!canAnalyze || analyzing}
            size="lg"
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-6 text-lg"
          >
            {analyzing ? (
              <>
                <svg className="animate-spin h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Analyzing...
              </>
            ) : (
              <>
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                Analyze & Generate Questions
              </>
            )}
          </Button>
        </div>

        {/* Error Display */}
        {analysisError && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-600">{analysisError}</p>
            </CardContent>
          </Card>
        )}

        {/* Analysis Results */}
        {analysisResponse && (
          <Card className="border-blue-200">
            <CardHeader>
              <CardTitle className="text-blue-600">Analysis Results</CardTitle>
              <CardDescription>AI-generated insights about your company and product</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="font-semibold text-lg mb-2">Analysis Summary</h3>
                <p className="text-slate-700 leading-relaxed">{analysisResponse.analysis_summary}</p>
              </div>

              <Separator />

              <div>
                <h3 className="font-semibold text-lg mb-3">Messaging Points</h3>
                <ul className="space-y-2">
                  {analysisResponse.messaging_points.map((point, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <svg className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span className="text-slate-700">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-semibold text-lg mb-3">Value Propositions</h3>
                <ul className="space-y-2">
                  {analysisResponse.value_propositions.map((prop, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <svg className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <span className="text-slate-700">{prop}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-semibold text-lg mb-3">Key Features</h3>
                <div className="flex flex-wrap gap-2">
                  {analysisResponse.key_features.map((feature, i) => (
                    <Badge key={i} variant="secondary" className="px-3 py-1">
                      {feature}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-lg mb-3">Unique Selling Points</h3>
                <ul className="space-y-2">
                  {analysisResponse.unique_selling_points.map((usp, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <svg className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      <span className="text-slate-700">{usp}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-semibold text-lg mb-2">Target Audience</h3>
                <p className="text-slate-700 bg-slate-100 p-3 rounded">{analysisResponse.target_audience}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Questions Section */}
        {questionsResponse && (
          <Card className="border-purple-200">
            <CardHeader>
              <CardTitle className="text-purple-600">Follow-up Questions</CardTitle>
              <CardDescription>
                {questionsResponse.total_questions} questions to refine your video scripts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-purple-50 p-4 rounded">
                <p className="text-sm text-purple-900">{questionsResponse.rationale}</p>
              </div>

              <div className="space-y-4">
                {questionsResponse.questions.map((question, i) => (
                  <div key={question.question_id} className="border rounded-lg p-4 bg-white">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-slate-600">
                            Question {i + 1}
                          </span>
                          <Badge variant={question.importance === 'high' ? 'default' : 'secondary'}>
                            {question.importance}
                          </Badge>
                          <Badge variant="outline">{question.category}</Badge>
                        </div>
                        <p className="font-medium text-slate-900 mb-2">{question.question_text}</p>
                        <p className="text-xs text-slate-500 italic">
                          Suggested format: {question.suggested_answer_format}
                        </p>
                      </div>
                    </div>
                    <Textarea
                      placeholder="Enter your answer..."
                      value={answers[question.question_id] || ''}
                      onChange={(e) => setAnswers(prev => ({ ...prev, [question.question_id]: e.target.value }))}
                      rows={2}
                      className="mt-3"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Persona Configuration */}
        {questionsResponse && (
          <Card className="border-indigo-200">
            <CardHeader>
              <CardTitle className="text-indigo-600">Persona Configuration</CardTitle>
              <CardDescription>
                Define personas for different video scripts (e.g., CEO, Product Manager, Sales Rep)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {personas.map((persona, index) => (
                <div key={index} className="border rounded-lg p-4 bg-white space-y-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-slate-700">Persona {index + 1}</span>
                    {personas.length > 1 && (
                      <Button
                        onClick={() => removePersona(index)}
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <Label htmlFor={`persona-name-${index}`}>Name *</Label>
                      <Input
                        id={`persona-name-${index}`}
                        placeholder="e.g., Sarah Chen"
                        value={persona.name}
                        onChange={(e) => updatePersona(index, 'name', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor={`persona-role-${index}`}>Role *</Label>
                      <Input
                        id={`persona-role-${index}`}
                        placeholder="e.g., CEO, Sales Rep"
                        value={persona.role}
                        onChange={(e) => updatePersona(index, 'role', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor={`persona-tone-${index}`}>Tone</Label>
                      <Input
                        id={`persona-tone-${index}`}
                        placeholder="e.g., Professional, Friendly"
                        value={persona.tone}
                        onChange={(e) => updatePersona(index, 'tone', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ))}

              <Button
                onClick={addPersona}
                variant="outline"
                className="w-full border-dashed"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add Another Persona
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Generate Scripts CTA */}
        {questionsResponse && (
          <div className="text-center">
            <Button
              onClick={handleGenerateScripts}
              disabled={!canGenerateScripts || generatingScripts}
              size="lg"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-6 text-lg"
            >
              {generatingScripts ? (
                <>
                  <svg className="animate-spin h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Generating Scripts...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                  Generate Video Scripts
                </>
              )}
            </Button>
          </div>
        )}

        {/* Scripts Error */}
        {scriptsError && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-red-600">{scriptsError}</p>
            </CardContent>
          </Card>
        )}

        {/* Scripts Output */}
        {scriptsResponse && (
          <Card className="border-green-200">
            <CardHeader>
              <CardTitle className="text-green-600">Generated Video Scripts</CardTitle>
              <CardDescription>
                Personalized scripts ready for your video production
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Display the raw response in a formatted way */}
              {typeof scriptsResponse === 'string' ? (
                <div className="space-y-4">
                  <div className="bg-white border rounded-lg p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-lg">Generated Scripts</h3>
                      <CopyButton text={scriptsResponse} label="Copy All Scripts" />
                    </div>
                    <div className="prose max-w-none">
                      <pre className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                        {scriptsResponse}
                      </pre>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white border rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-lg">Script Data</h3>
                    <CopyButton text={JSON.stringify(scriptsResponse, null, 2)} label="Copy JSON" />
                  </div>
                  <pre className="bg-slate-50 p-4 rounded text-xs overflow-auto max-h-96">
                    {JSON.stringify(scriptsResponse, null, 2)}
                  </pre>
                </div>
              )}

              {/* If response has specific structure, render it properly */}
              {scriptsResponse.scripts && Array.isArray(scriptsResponse.scripts) && (
                <div className="space-y-4">
                  {scriptsResponse.scripts.map((script: any, index: number) => (
                    <div key={index} className="bg-white border rounded-lg p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-semibold text-lg">{script.persona_name || `Script ${index + 1}`}</h3>
                          {script.persona_role && (
                            <p className="text-sm text-slate-600">{script.persona_role}</p>
                          )}
                        </div>
                        <CopyButton text={script.script_text || script.content || JSON.stringify(script)} />
                      </div>
                      <div className="prose max-w-none">
                        <p className="whitespace-pre-wrap text-slate-700 leading-relaxed">
                          {script.script_text || script.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
