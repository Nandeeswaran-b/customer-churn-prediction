import React, { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { 
  Shield, Database, Award, User, RefreshCw, AlertTriangle, 
  CheckCircle, ChevronRight, Search, Mail, Info, TrendingUp 
} from 'lucide-react'

// Environment Configurations
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ""
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ""
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000"

// Try initializing Supabase client
let supabase = null
if (SUPABASE_URL && SUPABASE_ANON_KEY && !SUPABASE_URL.includes("your-project-id")) {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
}

export default function App() {
  const [activeTab, setActiveTab] = useState('overview')
  const [dbMode, setDbMode] = useState('Checking...')
  
  // Data States
  const [customers, setCustomers] = useState([])
  const [subscriptions, setSubscriptions] = useState([])
  const [activities, setActivities] = useState([])
  const [predictions, setPredictions] = useState([])
  const [mlMetrics, setMlMetrics] = useState(null)
  
  // Filtering & Selection States
  const [geoFilter, setGeoFilter] = useState('All')
  const [planFilter, setPlanFilter] = useState('All')
  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [dbTable, setDbTable] = useState('customers')

  // Simulator & Outreach States
  const [simulatedFeatures, setSimulatedFeatures] = useState(null)
  const [simProb, setSimProb] = useState(null)
  const [simRiskSegment, setSimRiskSegment] = useState(null)
  const [simDrivers, setSimDrivers] = useState([])
  const [simLoading, setSimLoading] = useState(false)
  const [emailDraft, setEmailDraft] = useState(null)
  const [showEmailDraft, setShowEmailDraft] = useState(false)
  const [selectedCampaign, setSelectedCampaign] = useState('none')
  
  // Loading & Action States
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [notification, setNotification] = useState(null)

  // Add Customer Form States
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    gender: 'Female',
    age: 30,
    geography: 'Maharashtra',
    plan_name: 'Basic',
    monthly_rate: 299.00,
    tenure_months: 12,
    contract_type: 'Month-to-month',
    paperless_billing: true,
    payment_method: 'Credit card',
    logins_last_30_days: 15,
    support_tickets_opened: 1,
    data_usage_gb: 45.0
  })

  // File Upload State
  const [csvFile, setCsvFile] = useState(null)

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    setActionLoading(true)
    try {
      const res = await fetch(`${API_URL}/add_customer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
      const data = await res.json()
      if (res.ok) {
        showNotification("success", `Customer ${formData.first_name} added! Risk: ${data.risk_segment} (${(data.churn_probability*100).toFixed(0)}%)`)
        setFormData({
          first_name: '',
          last_name: '',
          email: '',
          gender: 'Female',
          age: 30,
          geography: 'Maharashtra',
          plan_name: 'Basic',
          monthly_rate: 299.00,
          tenure_months: 12,
          contract_type: 'Month-to-month',
          paperless_billing: true,
          payment_method: 'Credit card',
          logins_last_30_days: 15,
          support_tickets_opened: 1,
          data_usage_gb: 45.0
        })
        await loadData()
      } else {
        showNotification("error", data.detail || "Failed to add customer.")
      }
    } catch (err) {
      showNotification("error", "Error contacting backend API.")
    } finally {
      setActionLoading(false)
    }
  }

  const handleCsvUpload = async (e) => {
    e.preventDefault()
    if (!csvFile) {
      showNotification("error", "Please select a CSV file first.")
      return
    }
    setActionLoading(true)
    const form = new FormData()
    form.append("file", csvFile)
    
    try {
      const res = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        body: form
      })
      const data = await res.json()
      if (res.ok) {
        showNotification("success", data.message || "CSV uploaded successfully!")
        setCsvFile(null)
        const fileInput = document.getElementById("csv-file-input")
        if (fileInput) fileInput.value = ""
        await loadData()
      } else {
        showNotification("error", data.detail || "Failed to upload CSV.")
      }
    } catch (err) {
      showNotification("error", "Error contacting backend API.")
    } finally {
      setActionLoading(false)
    }
  }

  // Fetch all database tables
  const loadData = async () => {
    setLoading(true)
    try {
      let custData = []
      let subData = []
      let actData = []
      let predData = []

      if (supabase) {
        setDbMode('Supabase (Cloud)')
        // Fetch from Supabase
        const { data: cust } = await supabase.from('customers').select('*')
        const { data: sub } = await supabase.from('subscriptions').select('*')
        const { data: act } = await supabase.from('customer_activity').select('*')
        const { data: pred } = await supabase.from('churn_predictions').select('*')
        
        custData = cust || []
        subData = sub || []
        actData = act || []
        predData = pred || []
      } else {
        setDbMode('SQLite (Local Fallback)')
        // Fetch from FastAPI proxy
        const resCust = await fetch(`${API_URL}/data/customers`)
        const resSub = await fetch(`${API_URL}/data/subscriptions`)
        const resAct = await fetch(`${API_URL}/data/customer_activity`)
        const resPred = await fetch(`${API_URL}/data/churn_predictions`)
        
        if (resCust.ok) custData = await resCust.json()
        if (resSub.ok) subData = await resSub.json()
        if (resAct.ok) actData = await resAct.json()
        if (resPred.ok) predData = await resPred.json()
      }

      setCustomers(custData)
      setSubscriptions(subData)
      setActivities(actData)
      setPredictions(predData)

      // Set default selected customer if none selected yet
      if (predData.length > 0 && !selectedCustomerId) {
        setSelectedCustomerId(predData[0].customer_id)
      }
    } catch (e) {
      console.error("Error loading database tables:", e)
      showNotification("error", "Database connection error. Ensure backend is running.")
    } finally {
      setLoading(false)
    }
  }

  // Fetch ML benchmarks
  const loadMlMetrics = async () => {
    try {
      const res = await fetch(`${API_URL}/metrics`)
      if (res.ok) {
        const data = await res.json()
        setMlMetrics(data)
      }
    } catch (e) {
      console.error("Error loading ML metrics:", e)
    }
  }

  useEffect(() => {
    loadData()
    loadMlMetrics()
  }, [])

  // Sync simulator state when selected customer changes
  useEffect(() => {
    const profile = predictions.find(p => p.customer_id === selectedCustomerId)
    if (profile) {
      const cust = customers.find(c => c.id === selectedCustomerId) || {}
      const sub = subscriptions.find(s => s.customer_id === selectedCustomerId) || {}
      const act = activities.find(a => a.customer_id === selectedCustomerId) || {}
      
      const initialFeatures = {
        age: cust.age || 30,
        gender: cust.gender || 'Female',
        geography: cust.geography || 'Maharashtra',
        plan_name: sub.plan_name || 'Basic',
        monthly_rate: sub.monthly_rate || 299.0,
        tenure_months: sub.tenure_months || 12,
        contract_type: sub.contract_type || 'Month-to-month',
        paperless_billing: sub.paperless_billing !== undefined ? !!sub.paperless_billing : true,
        payment_method: sub.payment_method || 'Credit card',
        logins_last_30_days: act.logins_last_30_days || 15,
        support_tickets_opened: act.support_tickets_opened || 1,
        data_usage_gb: act.data_usage_gb || 45.0
      }
      setSimulatedFeatures(initialFeatures)
      setSimProb(profile.churn_probability)
      setSimRiskSegment(profile.risk_segment)
      setSimDrivers(profile.key_churn_drivers || [])
      setEmailDraft(null)
      setShowEmailDraft(false)
    } else {
      setSimulatedFeatures(null)
      setSimProb(null)
      setSimRiskSegment(null)
      setSimDrivers([])
      setEmailDraft(null)
      setShowEmailDraft(false)
    }
  }, [selectedCustomerId, predictions, customers, subscriptions, activities])

  const runSimulation = async (features) => {
    if (!features) return
    setSimLoading(true)
    try {
      const res = await fetch(`${API_URL}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(features)
      })
      if (res.ok) {
        const data = await res.json()
        setSimProb(data.churn_probability)
        setSimRiskSegment(data.risk_segment)
        setSimDrivers(data.key_churn_drivers || [])
      }
    } catch (e) {
      console.error("Simulation request failed:", e)
    } finally {
      setSimLoading(false)
    }
  }

  const handleSimFeatureChange = (name, value) => {
    const updated = { ...simulatedFeatures, [name]: value }
    setSimulatedFeatures(updated)
    runSimulation(updated)
  }

  const generateEmailDraft = (profile) => {
    const name = profile.first_name;
    const tickets = profile.support_tickets_opened;
    const drivers = profile.key_churn_drivers || [];
    
    let subject = `Special Loyalty Offer for ${name} | ChurnGuard AI`;
    let body = `Dear ${name},\n\n`;
    
    body += `I hope you are doing well. We wanted to reach out today to thank you for being a valued ChurnGuard member, and to offer some exclusive updates for your account.\n\n`;
    
    if (drivers.some(d => d.includes("Tickets"))) {
      body += `We noticed you've recently had to open ${tickets} support tickets. We sincerely apologize for any service friction you experienced. Our customer success leadership team has audited your ticket history to ensure all issues are fully resolved. To show our appreciation, we have credited ₹2,000.00 to your account balance, which will automatically apply to your next invoice.\n\n`;
    }
    
    if (drivers.some(d => d.includes("Month-to-Month"))) {
      body += `We also noticed you are currently on our Month-to-month renewal plan. We would love to help you lock in a lower billing tier. If you upgrade to our 1-Year subscription contract today, we will apply an extra 15% discount, reducing your standard monthly rate.\n\n`;
    } else if (drivers.some(d => d.includes("Rate"))) {
      body += `We want to make sure you are getting the absolute best value for your subscription. If you feel your current subscription rate is too high, we can right-size your account plan to a Standard tier with a lower monthly billing rate while keeping your critical data features active.\n\n`;
    }
    
    if (drivers.some(d => d.includes("Engagement") || d.includes("Logins"))) {
      body += `Additionally, we have launched new interactive analytics dashboards on the platform this month. I'd love to schedule a quick 10-minute onboarding review session to walk you through these updates and ensure you are maximizing your data usage benefits.\n\n`;
    }
    
    body += `Please let us know if you would like to apply any of these updates to your account, or simply reply to this email to connect with a personal account manager.\n\n`;
    body += `Warm regards,\n\nCustomer Loyalty Team\nChurnGuard AI`;
    
    setEmailDraft({ subject, body })
    setShowEmailDraft(true)
  }

  // Show status popup
  const showNotification = (type, text) => {
    setNotification({ type, text })
    setTimeout(() => setNotification(null), 5000)
  }

  // Load High/Low Churn Risk presets for easy demo testing
  const loadPreset = (type) => {
    const randomId = Math.floor(Math.random() * 900) + 100;
    if (type === 'high_risk') {
      setFormData({
        first_name: 'Rajesh',
        last_name: 'Kumar',
        email: `rajesh.kumar${randomId}@gmail.com`,
        gender: 'Male',
        age: 42,
        geography: 'Telangana',
        plan_name: 'Premium',
        monthly_rate: 1499.00,
        tenure_months: 3,
        contract_type: 'Month-to-month',
        paperless_billing: true,
        payment_method: 'Electronic check',
        logins_last_30_days: 2,
        support_tickets_opened: 5,
        data_usage_gb: 120.0
      });
      showNotification("success", "Loaded High-Risk Customer Preset!");
    } else {
      setFormData({
        first_name: 'Priyanka',
        last_name: 'Sharma',
        email: `priyanka.sharma${randomId}@gmail.com`,
        gender: 'Female',
        age: 29,
        geography: 'Karnataka',
        plan_name: 'Standard',
        monthly_rate: 599.00,
        tenure_months: 24,
        contract_type: 'Two year',
        paperless_billing: false,
        payment_method: 'Credit card',
        logins_last_30_days: 25,
        support_tickets_opened: 0,
        data_usage_gb: 80.0
      });
      showNotification("success", "Loaded Low-Risk Customer Preset!");
    }
  };

  // Trigger Ingestion
  const handleIngest = async () => {
    setActionLoading(true)
    try {
      const res = await fetch(`${API_URL}/ingest`, { method: 'POST' })
      const data = await res.json()
      if (res.ok) {
        showNotification("success", "Ingestion launched! Waiting 3 seconds...")
        setTimeout(async () => {
          await loadData()
          await loadMlMetrics()
          setActionLoading(false)
        }, 3000)
      } else {
        showNotification("error", data.detail || "Ingestion trigger failed.")
        setActionLoading(false)
      }
    } catch (e) {
      showNotification("error", "Failed to contact backend API.")
      setActionLoading(false)
    }
  }

  // Trigger Training
  const handleTrain = async () => {
    setActionLoading(true)
    try {
      const res = await fetch(`${API_URL}/train`, { method: 'POST' })
      const data = await res.json()
      if (res.ok) {
        showNotification("success", "ML Retraining launched! Refreshing in 5 seconds...")
        setTimeout(async () => {
          await loadData()
          await loadMlMetrics()
          setActionLoading(false)
        }, 5000)
      } else {
        showNotification("error", data.detail || "Training trigger failed.")
        setActionLoading(false)
      }
    } catch (e) {
      showNotification("error", "Failed to contact backend API.")
      setActionLoading(false)
    }
  }

  // Pre-join master data for UI computations
  const getJoinedData = () => {
    return customers.map(c => {
      const sub = subscriptions.find(s => s.customer_id === c.id) || {}
      const act = activities.find(a => a.customer_id === c.id) || {}
      return { ...c, ...sub, ...act, customer_id: c.id }
    })
  }

  const joinedData = getJoinedData()

  // Apply selectors
  const filteredData = joinedData.filter(d => {
    const geoMatch = geoFilter === 'All' || d.geography === geoFilter
    const planMatch = planFilter === 'All' || d.plan_name === planFilter
    return geoMatch && planMatch
  })

  // Filter Predictions
  const filteredPredictions = predictions.map(p => {
    const profile = joinedData.find(d => d.customer_id === p.customer_id) || {}
    return { ...p, ...profile }
  }).filter(d => {
    const geoMatch = geoFilter === 'All' || d.geography === geoFilter
    const planMatch = planFilter === 'All' || d.plan_name === planFilter
    return geoMatch && planMatch
  })

  // Executive Overview KPIs
  const totalCount = filteredData.length
  const churnedCount = filteredData.filter(d => d.has_churned === true || d.has_churned === 1).length
  const churnRate = totalCount > 0 ? ((churnedCount / totalCount) * 100) : 0
  const activeCount = filteredPredictions.length
  const highRiskCount = filteredPredictions.filter(p => p.risk_segment === 'High').length
  const highRiskPct = activeCount > 0 ? ((highRiskCount / activeCount) * 100) : 0
  
  // Financial Risk Calculations
  const highRiskActiveCustomers = filteredPredictions.filter(p => p.risk_segment === 'High')
  const revenueAtRisk = highRiskActiveCustomers.reduce((acc, curr) => acc + (curr.monthly_rate || 0), 0)

  // Chart 1: Churn by Contract Type
  const getContractChartData = () => {
    const contracts = [...new Set(filteredData.map(d => d.contract_type))].filter(Boolean)
    return contracts.map(c => {
      const subset = filteredData.filter(d => d.contract_type === c)
      const churned = subset.filter(d => d.has_churned === true || d.has_churned === 1).length
      const rate = subset.length > 0 ? ((churned / subset.length) * 100) : 0
      return { name: c, ChurnRate: parseFloat(rate.toFixed(1)) }
    })
  }

  // Chart 2: Churn by Tickets Opened
  const getTicketChartData = () => {
    const ticketCounts = [0, 1, 2, 3, 4, 5, 6, 7, 8]
    return ticketCounts.map(t => {
      const subset = filteredData.filter(d => d.support_tickets_opened === t)
      const churned = subset.filter(d => d.has_churned === true || d.has_churned === 1).length
      const rate = subset.length > 0 ? ((churned / subset.length) * 100) : 0
      return { tickets: t, ChurnRate: parseFloat(rate.toFixed(1)) }
    })
  }

  // Chart 3: Risk Segments Composition
  const getRiskComposition = () => {
    const segments = ['Low', 'Medium', 'High']
    const colors = ['#3ECF8E', '#FFBF00', '#FF4B4B']
    return segments.map((seg, idx) => {
      const count = filteredPredictions.filter(p => p.risk_segment === seg).length
      return { name: seg, value: count, color: colors[idx] }
    })
  }

  // Chart 4: Risk Probability distribution
  const getProbDistribution = () => {
    const bins = [
      { name: '0-10%', min: 0, max: 0.1 },
      { name: '10-30%', min: 0.1, max: 0.3 },
      { name: '30-50%', min: 0.3, max: 0.5 },
      { name: '50-70%', min: 0.5, max: 0.7 },
      { name: '70-90%', min: 0.7, max: 0.9 },
      { name: '90-100%', min: 0.9, max: 1.0 }
    ]
    return bins.map(b => {
      const count = filteredPredictions.filter(p => p.churn_probability >= b.min && p.churn_probability < b.max).length
      return { range: b.name, Customers: count }
    })
  }

  // Helper for ML Model Diagnostics chart
  const getModelComparisonData = () => {
    if (!mlMetrics || !mlMetrics.metrics) return []
    return [
      { name: 'Accuracy', 'Logistic Regression': mlMetrics.metrics['Logistic Regression']?.Accuracy * 100, 'Random Forest': mlMetrics.metrics['Random Forest']?.Accuracy * 100, 'XGBoost': mlMetrics.metrics['XGBoost']?.Accuracy * 100 },
      { name: 'Precision', 'Logistic Regression': mlMetrics.metrics['Logistic Regression']?.Precision * 100, 'Random Forest': mlMetrics.metrics['Random Forest']?.Precision * 100, 'XGBoost': mlMetrics.metrics['XGBoost']?.Precision * 100 },
      { name: 'Recall', 'Logistic Regression': mlMetrics.metrics['Logistic Regression']?.Recall * 100, 'Random Forest': mlMetrics.metrics['Random Forest']?.Recall * 100, 'XGBoost': mlMetrics.metrics['XGBoost']?.Recall * 100 },
      { name: 'F1-Score', 'Logistic Regression': mlMetrics.metrics['Logistic Regression']?.['F1-Score'] * 100, 'Random Forest': mlMetrics.metrics['Random Forest']?.['F1-Score'] * 100, 'XGBoost': mlMetrics.metrics['XGBoost']?.['F1-Score'] * 100 },
      { name: 'ROC-AUC', 'Logistic Regression': mlMetrics.metrics['Logistic Regression']?.['ROC-AUC'] * 100, 'Random Forest': mlMetrics.metrics['Random Forest']?.['ROC-AUC'] * 100, 'XGBoost': mlMetrics.metrics['XGBoost']?.['ROC-AUC'] * 100 }
    ]
  }

  // Strategic campaign simulation calculation
  const getCampaignSimulation = () => {
    if (selectedCampaign === 'none') return null
    
    let targetCount = 0
    let originalRiskRevenue = 0
    let simulatedRiskRevenue = 0
    let campaignCost = 0
    
    predictions.forEach(p => {
      const profile = joinedData.find(d => d.customer_id === p.customer_id) || {}
      const isHighRisk = p.risk_segment === 'High'
      const rate = profile.monthly_rate || 0
      
      if (isHighRisk) {
        originalRiskRevenue += rate
      }
      
      let match = false
      let simProb = p.churn_probability
      let newRate = rate
      
      if (selectedCampaign === 'contract') {
        // Switch Month-to-month to 1-Year Contract (15% Disc)
        if (profile.contract_type === 'Month-to-month') {
          match = true
          simProb = p.churn_probability * 0.20
          newRate = rate * 0.85
          campaignCost += (rate * 0.15)
        }
      } else if (selectedCampaign === 'tickets') {
        // Audit & Resolve support friction (Limit Tickets to 0)
        if (profile.support_tickets_opened >= 3) {
          match = true
          simProb = p.churn_probability * 0.25
          campaignCost += 100 // Amortized monthly success team cost per user
        }
      } else if (selectedCampaign === 'rightsize') {
        // Plan Right-Sizing (Downgrade Premium to Standard)
        if (profile.plan_name === 'Premium' && rate >= 1200 && profile.data_usage_gb <= 150) {
          match = true
          simProb = p.churn_probability * 0.35
          newRate = 650.00
          campaignCost += (rate - 650.00)
        }
      } else if (selectedCampaign === 'engagement') {
        // Platform Onboarding & Engagement (Boost logins to 15 min)
        if (profile.logins_last_30_days < 10) {
          match = true
          simProb = p.churn_probability * 0.40
        }
      }
      
      const newRiskSegment = simProb >= 0.7 ? 'High' : simProb >= 0.3 ? 'Medium' : 'Low'
      
      if (match) {
        targetCount++
      }
      
      if (newRiskSegment === 'High') {
        simulatedRiskRevenue += newRate
      }
    });
    
    const revenueSaved = originalRiskRevenue - simulatedRiskRevenue - campaignCost
    
    return {
      targetCount,
      originalRiskRevenue,
      simulatedRiskRevenue,
      campaignCost,
      revenueSaved
    }
  }
  
  const campaignSim = getCampaignSimulation()

  const getStateRiskMatrix = () => {
    const statesList = [
      'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Delhi', 'Uttar Pradesh',
      'Gujarat', 'Telangana', 'Kerala', 'West Bengal', 'Rajasthan'
    ];
    
    return statesList.map(state => {
      const stateData = joinedData.filter(d => d.geography === state);
      const stateActivePredictions = predictions.map(p => {
        const profile = joinedData.find(d => d.customer_id === p.customer_id) || {};
        return { ...p, ...profile };
      }).filter(d => d.geography === state);
      
      const totalStateCount = stateData.length;
      const activeStateCount = stateActivePredictions.length;
      const highRiskStateCount = stateActivePredictions.filter(p => p.risk_segment === 'High').length;
      const revenueAtRisk = stateActivePredictions
        .filter(p => p.risk_segment === 'High')
        .reduce((sum, curr) => sum + (curr.monthly_rate || 0), 0);
        
      const highRiskPercentage = activeStateCount > 0 ? (highRiskStateCount / activeStateCount) * 100 : 0;
      
      return {
        state,
        totalCustomers: totalStateCount,
        activeCustomers: activeStateCount,
        highRiskCount: highRiskStateCount,
        highRiskPercentage,
        revenueAtRisk
      };
    }).sort((a, b) => b.revenueAtRisk - a.revenueAtRisk);
  };

  const getTopAtRiskVips = () => {
    return predictions
      .filter(p => p.risk_segment === 'High')
      .map(p => {
        const profile = joinedData.find(d => d.customer_id === p.customer_id) || {};
        return { ...p, ...profile };
      })
      .filter(d => {
        const geoMatch = geoFilter === 'All' || d.geography === geoFilter;
        const planMatch = planFilter === 'All' || d.plan_name === planFilter;
        return geoMatch && planMatch;
      })
      .sort((a, b) => (b.monthly_rate || 0) - (a.monthly_rate || 0))
      .slice(0, 5);
  };

  // Individual profile selection
  const selectedProfile = filteredPredictions.find(p => p.customer_id === selectedCustomerId)

  // AI Retention playbook mapping
  const getPlaybook = (drivers, first_name) => {
    const playbooks = []
    if (!drivers || drivers.length === 0) {
      return [{ action: "Standard Loyalty Engagement", desc: "No critical churn drivers identified. Send monthly product newsletters and feature updates to sustain interest." }]
    }
    
    if (drivers.some(d => d.includes("Month-to-Month"))) {
      playbooks.push({
        action: "Contract Upgrade Campaign",
        desc: `Offer ${first_name} a 15% discount on their subscription if they switch from Month-to-month to a 1-Year renewal contract.`
      })
    }
    if (drivers.some(d => d.includes("Tickets"))) {
      playbooks.push({
        action: "VIP Account Management Audit",
        desc: `Customer has experienced support friction. Assign a senior customer success manager to check open support history, credit ₹2000.00, and ensure complete resolution.`
      })
    }
    if (drivers.some(d => d.includes("Tenure"))) {
      playbooks.push({
        action: "Proactive Onboarding Assistance",
        desc: `Customer is in high-risk early lifecycle (<6 months). Send personalized onboarding links, tutorial materials, and trigger a customer success follow-up.`
      })
    }
    if (drivers.some(d => d.includes("Engagement") || d.includes("Logins"))) {
      playbooks.push({
        action: "Re-activation E-mail Campaign",
        desc: `Trigger an automated notification showing key platform advantages or case studies to prompt logins and usage.`
      })
    }
    if (drivers.some(d => d.includes("Rate"))) {
      playbooks.push({
        action: "Plan Right-sizing Outreach",
        desc: `Schedule a pricing review. If they're on Premium but underutilizing data, offer an optimization downgrade to Standard to prevent full cancellation.`
      })
    }

    if (playbooks.length === 0) {
      playbooks.push({ action: "Standard Loyalty Review", desc: "Monitor usage signals. Keep customer success channels open for queries." })
    }
    return playbooks
  }

  return (
    <div className="app-container">
      {/* Sidebar Panel */}
      <aside className="sidebar">
        <div className="logo-area">
          <Shield size={28} style={{ stroke: 'url(#gradient-logo)' }} />
          <span>ChurnGuard AI</span>
        </div>
        
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
          <button 
            className={`btn ${activeTab === 'overview' ? '' : 'btn-secondary'}`}
            onClick={() => setActiveTab('overview')}
          >
            <Database size={18} /> Executive Dashboard
          </button>
          
          <button 
            className={`btn ${activeTab === 'ml' ? '' : 'btn-secondary'}`}
            onClick={() => setActiveTab('ml')}
          >
            <Award size={18} /> ML Model Analysis
          </button>

          <button 
            className={`btn ${activeTab === 'lookup' ? '' : 'btn-secondary'}`}
            onClick={() => setActiveTab('lookup')}
          >
            <User size={18} /> Customer Risk Profiles
          </button>

          <button 
            className={`btn ${activeTab === 'explorer' ? '' : 'btn-secondary'}`}
            onClick={() => setActiveTab('explorer')}
          >
            <Database size={18} /> Database Explorer
          </button>

          <button 
            className={`btn ${activeTab === 'ingest-data' ? '' : 'btn-secondary'}`}
            onClick={() => setActiveTab('ingest-data')}
          >
            <RefreshCw size={18} /> Add & Upload Data
          </button>
        </nav>

        <div style={{ marginTop: 'auto' }}>
          <p className="sidebar-title">Database Status</p>
          <div style={{ marginTop: '0.5rem' }}>
            <span className={dbMode.includes('Supabase') ? 'badge badge-supabase' : 'badge badge-sqlite'}>
              {dbMode}
            </span>
          </div>

          <p className="sidebar-title" style={{ marginTop: '1.5rem' }}>Control Center</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.75rem' }}>
            <button 
              className="btn btn-secondary" 
              onClick={handleIngest} 
              disabled={actionLoading}
              style={{ fontSize: '0.85rem' }}
            >
              <RefreshCw size={14} className={actionLoading ? 'spin' : ''} /> Re-Generate Data
            </button>
            <button 
              className="btn btn-secondary" 
              onClick={handleTrain} 
              disabled={actionLoading}
              style={{ fontSize: '0.85rem' }}
            >
              <RefreshCw size={14} className={actionLoading ? 'spin' : ''} /> Retrain ML Models
            </button>
          </div>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="main-content">
        {/* Top Header */}
        <header className="header-row">
          <div>
            <h1 className="main-title">ChurnGuard Dashboard</h1>
            <p className="subtitle">Retention analytics, customer risk monitoring, and recovery workflows built for real operations.</p>
          </div>
          
          <div style={{ display: 'flex', gap: '1rem' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Geography</label>
              <select 
                className="select-input"
                value={geoFilter}
                onChange={e => setGeoFilter(e.target.value)}
              >
                <option value="All">All Regions</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
                <option value="Delhi">Delhi</option>
                <option value="Uttar Pradesh">Uttar Pradesh</option>
                <option value="Gujarat">Gujarat</option>
                <option value="Telangana">Telangana</option>
                <option value="Kerala">Kerala</option>
                <option value="West Bengal">West Bengal</option>
                <option value="Rajasthan">Rajasthan</option>
              </select>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Plan Tier</label>
              <select 
                className="select-input"
                value={planFilter}
                onChange={e => setPlanFilter(e.target.value)}
              >
                <option value="All">All Plans</option>
                <option value="Basic">Basic</option>
                <option value="Standard">Standard</option>
                <option value="Premium">Premium</option>
              </select>
            </div>
          </div>
        </header>

        {/* Global Notifications popup */}
        {notification && (
          <div style={{ 
            backgroundColor: notification.type === 'success' ? 'rgba(62,207,142,0.1)' : 'rgba(255,75,75,0.1)',
            border: `1px solid ${notification.type === 'success' ? 'var(--success)' : 'var(--secondary)'}`,
            color: notification.type === 'success' ? 'var(--success)' : 'var(--secondary)',
            padding: '1rem 1.5rem',
            borderRadius: '10px',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            {notification.type === 'success' ? <CheckCircle size={20} /> : <AlertTriangle size={20} />}
            <span>{notification.text}</span>
          </div>
        )}

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '1rem' }}>
            <div className="spinner"></div>
            <p style={{ color: 'var(--text-muted)' }}>Loading database tables...</p>
          </div>
        ) : (
          <>
            {/* ================= TAB 1: EXECUTIVE OVERVIEW ================= */}
            {activeTab === 'overview' && (
              <div>
                {/* 5 KPI cards */}
                <div className="metrics-grid">
                  <div className="card kpi-card">
                    <p className="kpi-label">Total Evaluated Customers</p>
                    <p className="kpi-value">{totalCount.toLocaleString()}</p>
                  </div>
                  <div className="card kpi-card">
                    <p className="kpi-label">Historical Churn Rate</p>
                    <p className="kpi-value">{churnRate.toFixed(1)}%</p>
                  </div>
                  <div className="card kpi-card">
                    <p className="kpi-label">Currently Active Accounts</p>
                    <p className="kpi-value">{activeCount.toLocaleString()}</p>
                  </div>
                  <div className="card kpi-card">
                    <p className="kpi-label">High-Risk Active Accounts</p>
                    <p className="kpi-value danger">{highRiskCount} ({highRiskPct.toFixed(1)}%)</p>
                  </div>
                  <div className="card kpi-card">
                    <p className="kpi-label">Monthly Revenue at Risk</p>
                    <p className="kpi-value danger">₹{revenueAtRisk.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>
                  </div>
                </div>

                {/* Interactive Operations Grid */}
                <div className="dashboard-middle-grid" style={{ marginBottom: '2.5rem' }}>
                  
                  {/* State-wise Churn Leaderboard Matrix */}
                  <div className="card">
                    <h3 className="chart-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>📍 State-wise Churn Risk Matrix</span>
                      {geoFilter !== 'All' && (
                        <button 
                          className="btn btn-secondary" 
                          style={{ width: 'auto', padding: '0.2rem 0.5rem', fontSize: '0.75rem', margin: 0 }}
                          onClick={() => setGeoFilter('All')}
                        >
                          Clear Filter
                        </button>
                      )}
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                      Key metrics across India's regions. Click a row to filter dashboard to that state.
                    </p>
                    <div style={{ overflowY: 'auto', maxHeight: '320px' }}>
                      <table className="data-table" style={{ margin: 0, fontSize: '0.85rem' }}>
                        <thead>
                          <tr>
                            <th style={{ padding: '0.5rem' }}>State</th>
                            <th style={{ padding: '0.5rem' }}>Active Accounts</th>
                            <th style={{ padding: '0.5rem' }}>High-Risk</th>
                            <th style={{ padding: '0.5rem' }}>Revenue Risk</th>
                            <th style={{ padding: '0.5rem' }}>Risk Intensity</th>
                          </tr>
                        </thead>
                        <tbody>
                          {getStateRiskMatrix().map(item => {
                            const isSelected = geoFilter === item.state;
                            const intensityColor = item.highRiskPercentage >= 40 ? 'var(--secondary)' : item.highRiskPercentage >= 20 ? 'var(--warning)' : 'var(--success)';
                            return (
                              <tr 
                                key={item.state} 
                                onClick={() => setGeoFilter(item.state)}
                                style={{ 
                                  cursor: 'pointer',
                                  backgroundColor: isSelected ? 'rgba(133,0,255,0.08)' : 'transparent',
                                  borderLeft: isSelected ? '4px solid var(--primary)' : 'none'
                                }}
                              >
                                <td style={{ padding: '0.5rem', fontWeight: 600 }}>{item.state}</td>
                                <td style={{ padding: '0.5rem' }}>{item.activeCustomers}</td>
                                <td style={{ padding: '0.5rem', color: item.highRiskCount > 0 ? 'var(--secondary)' : 'var(--text-main)' }}>{item.highRiskCount}</td>
                                <td style={{ padding: '0.5rem', fontWeight: 'bold' }}>₹{item.revenueAtRisk.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                                <td style={{ padding: '0.5rem' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <div className="progress-container" style={{ margin: 0, height: '6px', width: '50px' }}>
                                      <div className="progress-bar" style={{ width: `${item.highRiskPercentage}%`, backgroundColor: intensityColor, backgroundImage: 'none' }}></div>
                                    </div>
                                    <span style={{ fontSize: '0.75rem', color: intensityColor, fontWeight: 700 }}>
                                      {item.highRiskPercentage.toFixed(0)}%
                                    </span>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Top At-Risk VIP Alerts */}
                  <div className="card">
                    <h3 className="chart-title">⚠️ At-Risk VIP Accounts</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                      Top 5 highest-paying active customer profiles at churn risk. Click inspect to open lookup draft.
                    </p>
                    <div style={{ overflowY: 'auto' }}>
                      <table className="data-table" style={{ margin: 0, fontSize: '0.85rem' }}>
                        <thead>
                          <tr>
                            <th style={{ padding: '0.5rem' }}>Name</th>
                            <th style={{ padding: '0.5rem' }}>State</th>
                            <th style={{ padding: '0.5rem' }}>Monthly Rate</th>
                            <th style={{ padding: '0.5rem' }}>Risk Prob</th>
                            <th style={{ padding: '0.5rem' }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {getTopAtRiskVips().length > 0 ? (
                            getTopAtRiskVips().map(vip => (
                              <tr key={vip.customer_id}>
                                <td style={{ padding: '0.5rem', fontWeight: 600 }}>{vip.first_name} {vip.last_name}</td>
                                <td style={{ padding: '0.5rem' }}>{vip.geography}</td>
                                <td style={{ padding: '0.5rem', fontWeight: 'bold' }}>₹{vip.monthly_rate?.toFixed(0)}</td>
                                <td style={{ padding: '0.5rem', color: 'var(--secondary)', fontWeight: 700 }}>
                                  {(vip.churn_probability * 100).toFixed(0)}%
                                </td>
                                <td style={{ padding: '0.5rem' }}>
                                  <button 
                                    className="btn" 
                                    style={{ width: 'auto', padding: '0.2rem 0.6rem', fontSize: '0.75rem', margin: 0 }}
                                    onClick={() => {
                                      setSelectedCustomerId(vip.customer_id);
                                      setActiveTab('lookup');
                                    }}
                                  >
                                    Inspect
                                  </button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                                No High-Risk VIP customers found for the active filters.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>

                {/* Grid of 4 Recharts charts */}
                <div className="charts-grid">
                  <div className="card chart-card">
                    <h3 className="chart-title"><TrendingUp size={18} /> Historical Churn Rate by Contract (%)</h3>
                    <div style={{ width: '100%', height: 300 }}>
                      <ResponsiveContainer>
                        <BarChart data={getContractChartData()} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                          <XAxis dataKey="name" stroke="var(--text-muted)" />
                          <YAxis stroke="var(--text-muted)" />
                          <Tooltip contentStyle={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--border-card)', color: '#fff' }} />
                          <Bar dataKey="ChurnRate" fill="var(--secondary)" radius={[4, 4, 0, 0]}>
                            {getContractChartData().map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={index === 0 ? 'var(--secondary)' : 'var(--primary)'} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="card chart-card">
                    <h3 className="chart-title"><TrendingUp size={18} /> Active Customer Risk Probability Distribution</h3>
                    <div style={{ width: '100%', height: 300 }}>
                      <ResponsiveContainer>
                        <BarChart data={getProbDistribution()} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                          <XAxis dataKey="range" stroke="var(--text-muted)" />
                          <YAxis stroke="var(--text-muted)" />
                          <Tooltip contentStyle={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--border-card)', color: '#fff' }} />
                          <Bar dataKey="Customers" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="card chart-card">
                    <h3 className="chart-title"><TrendingUp size={18} /> Historical Churn by Support Tickets Opened</h3>
                    <div style={{ width: '100%', height: 300 }}>
                      <ResponsiveContainer>
                        <LineChart data={getTicketChartData()} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                          <XAxis dataKey="tickets" stroke="var(--text-muted)" />
                          <YAxis stroke="var(--text-muted)" />
                          <Tooltip contentStyle={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--border-card)', color: '#fff' }} />
                          <Line type="monotone" dataKey="ChurnRate" stroke="var(--secondary)" strokeWidth={3} dot={{ r: 6 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="card chart-card">
                    <h3 className="chart-title"><TrendingUp size={18} /> Active Customer Risk Segment Share</h3>
                    <div style={{ width: '100%', height: 300, display: 'flex', alignItems: 'center' }}>
                      <ResponsiveContainer width="60%" height="100%">
                        <PieChart>
                          <Pie
                            data={getRiskComposition()}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {getRiskComposition().map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--border-card)', color: '#fff' }} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div style={{ width: '40%', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {getRiskComposition().map((entry, index) => (
                          <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: entry.color }}></div>
                            <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{entry.name}: {entry.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Strategic Churn Mitigation Campaign Planner */}
                <div style={{ marginTop: '2.5rem' }}>
                  <div className="card">
                    <h3 className="chart-title"><TrendingUp size={18} /> Strategic Churn Mitigation & Campaign Planner</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                      Select a retention campaign strategy to simulate its cumulative impact on active customer risk counts and revenue recovery.
                    </p>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '2rem', alignItems: 'start' }}>
                      <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label">Select Campaign Strategy</label>
                        <select 
                          className="select-input"
                          value={selectedCampaign}
                          onChange={e => setSelectedCampaign(e.target.value)}
                        >
                          <option value="none">-- Select Campaign strategy --</option>
                          <option value="contract">Upgrade Month-to-Month contracts to 1-Year (15% discount)</option>
                          <option value="tickets">VIP Support Resolution (Limit support tickets to 0 + ₹2000 credit)</option>
                          <option value="rightsize">Plan Right-Sizing (Downgrade low-usage Premium accounts to Standard)</option>
                          <option value="engagement">User Engagement Push (Onboarding push for low-login accounts)</option>
                        </select>
                        <div style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          * Simulations are calculated based on active predictions in the SQLite/Supabase database.
                        </div>
                      </div>
                      
                      {campaignSim ? (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                          <div style={{ backgroundColor: 'rgba(255,255,255,0.01)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-card)' }}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Target Audience Size</span>
                            <p style={{ fontSize: '1.75rem', fontWeight: 800, color: '#fff', marginTop: '0.25rem' }}>{campaignSim.targetCount} Accounts</p>
                          </div>
                          
                          <div style={{ backgroundColor: 'rgba(255,75,75,0.05)', padding: '1rem', borderRadius: '10px', border: '1px solid rgba(255,75,75,0.15)' }}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--secondary)' }}>Simulated Campaign Cost</span>
                            <p style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--secondary)', marginTop: '0.25rem' }}>₹{campaignSim.campaignCost.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}/mo</p>
                          </div>

                          <div style={{ backgroundColor: 'rgba(255,255,255,0.01)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border-card)' }}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Remaining Revenue at Churn Risk</span>
                            <p style={{ fontSize: '1.75rem', fontWeight: 800, color: '#fff', marginTop: '0.25rem' }}>₹{campaignSim.simulatedRiskRevenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}/mo</p>
                          </div>

                          <div style={{ backgroundColor: 'rgba(62,207,142,0.07)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--success)' }}>
                            <span style={{ fontSize: '0.8rem', color: 'var(--success)' }}>Net Revenue Saved</span>
                            <p style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--success)', marginTop: '0.25rem' }}>₹{campaignSim.revenueSaved.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}/mo</p>
                          </div>
                        </div>
                      ) : (
                        <div style={{ border: '1px dashed var(--border-card)', padding: '2.5rem', borderRadius: '10px', textAlign: 'center', color: 'var(--text-muted)' }}>
                          Select a churn mitigation strategy from the dropdown to run the simulation.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================= TAB 2: ML MODEL DETAILS ================= */}
            {activeTab === 'ml' && (
              <div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1.5rem' }}>🧠 Machine Learning Model Diagnostics</h2>
                {mlMetrics ? (
                  <div>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                      Models are cross-validated on the historical dataset. The champion model currently deployed is: <strong style={{ color: '#fff' }}>{mlMetrics.best_model}</strong>
                    </p>
                    
                    {/* Charts Grid */}
                    <div className="charts-grid" style={{ marginBottom: '2rem' }}>
                      {/* Model Comparison BarChart */}
                      <div className="card">
                        <h3 className="chart-title"><TrendingUp size={18} /> Candidate Model Performance Comparison (%)</h3>
                        <div style={{ width: '100%', height: 350 }}>
                          <ResponsiveContainer>
                            <BarChart data={getModelComparisonData()} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                              <XAxis dataKey="name" stroke="var(--text-muted)" />
                              <YAxis stroke="var(--text-muted)" unit="%" />
                              <Tooltip contentStyle={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--border-card)', color: '#fff' }} />
                              <Legend />
                              <Bar dataKey="Logistic Regression" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="Random Forest" fill="var(--warning)" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="XGBoost" fill="var(--success)" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Feature Importance Recharts BarChart */}
                      <div className="card">
                        <h3 className="chart-title">Feature Importance Mapping ({mlMetrics.best_model})</h3>
                        <div style={{ width: '100%', height: 350 }}>
                          <ResponsiveContainer>
                            <BarChart 
                              data={Object.entries(mlMetrics.feature_importance).slice(0, 10).map(([name, val]) => ({
                                name: name.replace('num__', '').replace('cat__', ''),
                                value: parseFloat((val * 100).toFixed(2))
                              })).reverse()} 
                              layout="vertical"
                              margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                              <XAxis type="number" stroke="var(--text-muted)" unit="%" />
                              <YAxis dataKey="name" type="category" stroke="var(--text-muted)" width={140} />
                              <Tooltip contentStyle={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--border-card)', color: '#fff' }} />
                              <Bar dataKey="value" fill="var(--warning)" radius={[0, 4, 4, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>

                    {/* Metric Table */}
                    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                      <table className="data-table" style={{ margin: 0 }}>
                        <thead>
                          <tr>
                            <th>Model Candidate</th>
                            <th>Accuracy</th>
                            <th>ROC-AUC</th>
                            <th>F1-Score</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.entries(mlMetrics.metrics).map(([modelName, values]) => (
                            <tr key={modelName} style={modelName === mlMetrics.best_model ? { backgroundColor: 'rgba(133,0,255,0.06)' } : {}}>
                              <td style={{ fontWeight: 600 }}>
                                {modelName} {modelName === mlMetrics.best_model && '⭐'}
                              </td>
                              <td>{(values.Accuracy * 100).toFixed(1)}%</td>
                              <td>{values["ROC-AUC"].toFixed(3)}</td>
                              <td>{(values["F1-Score"] * 100).toFixed(1)}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
                    <Info size={32} style={{ color: 'var(--primary)', marginBottom: '1rem' }} />
                    <p>No model artifacts loaded. Please trigger **Retrain ML Models** in the side panel.</p>
                  </div>
                )}
              </div>
            )}

            {/* ================= TAB 3: CUSTOMER LOOKUP ================= */}
            {activeTab === 'lookup' && (
              <div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>👤 Customer Risk Lookup Center</h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                  Analyze customer risk percentages, model explanations, and dynamically generated loyalty campaigns.
                </p>

                {/* Filter and selection */}
                <div className="card" style={{ marginBottom: '2rem', display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexGrow: 1, backgroundColor: 'rgba(255,255,255,0.04)', padding: '0.5rem 1rem', borderRadius: '10px', border: '1px solid var(--border-card)' }}>
                    <Search size={18} style={{ color: 'var(--text-muted)' }} />
                    <input 
                      type="text" 
                      className="text-input" 
                      placeholder="Search active profiles by name or email..." 
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      style={{ border: 'none', background: 'none', padding: 0, margin: 0, width: '100%' }}
                    />
                  </div>
                  
                  <div style={{ minWidth: '320px' }}>
                    <select 
                      className="select-input"
                      value={selectedCustomerId}
                      onChange={e => setSelectedCustomerId(e.target.value)}
                    >
                      <option value="">-- Select active customer --</option>
                      {filteredPredictions
                        .filter(p => {
                          const name = `${p.first_name} ${p.last_name}`.toLowerCase()
                          return name.includes(searchQuery.toLowerCase()) || p.email.toLowerCase().includes(searchQuery.toLowerCase())
                        })
                        .map(p => (
                          <option key={p.customer_id} value={p.customer_id}>
                            {p.first_name} {p.last_name} ({p.risk_segment} Risk - {(p.churn_probability*100).toFixed(0)}%)
                          </option>
                        ))
                      }
                    </select>
                  </div>
                </div>

                {selectedProfile ? (
                  <div className="profile-grid">
                    {/* Left details & Simulator */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      <div className="card">
                        <h3 className="chart-title"><User size={18} /> Demographics & Subscriptions</h3>
                        <table className="profile-table">
                          <tbody>
                            <tr>
                              <td>Full Name</td>
                              <td>{selectedProfile.first_name} {selectedProfile.last_name}</td>
                            </tr>
                            <tr>
                              <td>Email</td>
                              <td>{selectedProfile.email}</td>
                            </tr>
                            <tr>
                              <td>Gender / Age</td>
                              <td>{selectedProfile.gender} / {selectedProfile.age} yrs</td>
                            </tr>
                            <tr>
                              <td>Geography</td>
                              <td>{selectedProfile.geography}</td>
                            </tr>
                            <tr>
                              <td>Plan tier</td>
                              <td>{selectedProfile.plan_name}</td>
                            </tr>
                            <tr>
                              <td>Contract</td>
                              <td>{selectedProfile.contract_type}</td>
                            </tr>
                            <tr>
                              <td>Tenure</td>
                              <td>{selectedProfile.tenure_months} months</td>
                            </tr>
                            <tr>
                              <td>Monthly cost</td>
                              <td>₹{selectedProfile.monthly_rate?.toFixed(2)}/mo</td>
                            </tr>
                            <tr>
                              <td>Payment Mode</td>
                              <td>{selectedProfile.payment_method}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* What-If Risk Simulator */}
                      {simulatedFeatures && (
                        <div className="card">
                          <h3 className="chart-title">
                            <RefreshCw size={18} className={simLoading ? 'spin' : ''} /> What-If Risk Simulator
                          </h3>
                          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                            Adjust account settings and usage telemetry to simulate changes in churn probability.
                          </p>
                          
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div className="form-group" style={{ margin: 0 }}>
                              <label className="form-label">Contract Type</label>
                              <select 
                                className="select-input" 
                                value={simulatedFeatures.contract_type} 
                                onChange={e => handleSimFeatureChange('contract_type', e.target.value)}
                              >
                                <option value="Month-to-month">Month-to-month</option>
                                <option value="One year">One year</option>
                                <option value="Two year">Two year</option>
                              </select>
                            </div>
                            
                            <div className="form-group" style={{ margin: 0 }}>
                              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>Support Tickets Opened</span>
                                <strong style={{ color: 'var(--primary)' }}>{simulatedFeatures.support_tickets_opened}</strong>
                              </label>
                              <input 
                                type="range" min="0" max="8" step="1"
                                value={simulatedFeatures.support_tickets_opened} 
                                onChange={e => handleSimFeatureChange('support_tickets_opened', parseInt(e.target.value))}
                                style={{ width: '100%', accentColor: 'var(--primary)' }}
                              />
                            </div>

                            <div className="form-group" style={{ margin: 0 }}>
                              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>Logins (Last 30 Days)</span>
                                <strong style={{ color: 'var(--primary)' }}>{simulatedFeatures.logins_last_30_days}</strong>
                              </label>
                              <input 
                                type="range" min="1" max="30" step="1"
                                value={simulatedFeatures.logins_last_30_days} 
                                onChange={e => handleSimFeatureChange('logins_last_30_days', parseInt(e.target.value))}
                                style={{ width: '100%', accentColor: 'var(--primary)' }}
                              />
                            </div>

                            <div className="form-group" style={{ margin: 0 }}>
                              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>Monthly Rate (₹)</span>
                                <strong style={{ color: 'var(--primary)' }}>₹{simulatedFeatures.monthly_rate}</strong>
                              </label>
                              <input 
                                type="range" min="199" max="1599" step="50"
                                value={simulatedFeatures.monthly_rate} 
                                onChange={e => handleSimFeatureChange('monthly_rate', parseFloat(e.target.value))}
                                style={{ width: '100%', accentColor: 'var(--primary)' }}
                              />
                            </div>
                            
                            <div className="form-group" style={{ margin: 0 }}>
                              <label className="form-label">Payment Method</label>
                              <select 
                                className="select-input" 
                                value={simulatedFeatures.payment_method} 
                                onChange={e => handleSimFeatureChange('payment_method', e.target.value)}
                              >
                                <option value="Electronic check">Electronic check</option>
                                <option value="Mailed check">Mailed check</option>
                                <option value="Bank transfer">Bank transfer</option>
                                <option value="Credit card">Credit card</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right predictions & playbooks */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      <div className="card">
                        <h3 className="chart-title"><Shield size={18} /> Explainable Churn Risk Profile</h3>
                        
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                          <span style={{ fontSize: '1.1rem', fontWeight: 600 }}>Predicted Probability:</span>
                          <span className={`risk-badge ${selectedProfile.risk_segment.toLowerCase()}`}>{selectedProfile.risk_segment} Risk</span>
                        </div>

                        <p style={{ fontSize: '2.5rem', fontWeight: 800 }}>{(selectedProfile.churn_probability * 100).toFixed(1)}%</p>
                        
                        <div className="progress-container">
                          <div className="progress-bar" style={{ width: `${selectedProfile.churn_probability * 100}%` }}></div>
                        </div>

                        {/* Simulation Outcomes Side-by-Side */}
                        {simProb !== null && (
                          <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-card)', paddingTop: '1.25rem' }}>
                            <h4 style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Simulated Outcome:</h4>
                            
                            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                              <div style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.01)', padding: '0.5rem', borderRadius: '8px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.03)' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Current Churn</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{(selectedProfile.churn_probability * 100).toFixed(0)}%</div>
                                <span className={`risk-badge ${selectedProfile.risk_segment.toLowerCase()}`} style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', marginTop: '0.25rem', display: 'inline-block' }}>{selectedProfile.risk_segment}</span>
                              </div>
                              
                              <ChevronRight size={20} style={{ color: 'var(--text-muted)' }} />
                              
                              <div style={{ flex: 1, backgroundColor: 'rgba(133,0,255,0.05)', padding: '0.5rem', borderRadius: '8px', textAlign: 'center', border: '1px solid var(--primary)' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>Simulated Churn</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: simProb < 0.3 ? 'var(--success)' : simProb < 0.7 ? 'var(--warning)' : 'var(--secondary)' }}>{(simProb * 100).toFixed(0)}%</div>
                                <span className={`risk-badge ${simRiskSegment.toLowerCase()}`} style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', marginTop: '0.25rem', display: 'inline-block' }}>{simRiskSegment}</span>
                              </div>
                            </div>
                            
                            <div style={{ marginTop: '0.75rem', textAlign: 'center', fontSize: '0.85rem' }}>
                              {simProb < selectedProfile.churn_probability ? (
                                <span style={{ color: 'var(--success)', fontWeight: 600 }}>
                                  Risk reduced by {((selectedProfile.churn_probability - simProb) * 100).toFixed(0)}%
                                </span>
                              ) : simProb > selectedProfile.churn_probability ? (
                                <span style={{ color: 'var(--secondary)', fontWeight: 600 }}>
                                  Risk increased by {((simProb - selectedProfile.churn_probability) * 100).toFixed(0)}%
                                </span>
                              ) : (
                                <span style={{ color: 'var(--text-muted)' }}>No change in risk profile</span>
                              )}
                            </div>
                          </div>
                        )}

                        <div style={{ marginTop: '2rem' }}>
                          <h4 style={{ fontSize: '0.95rem', color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Primary Risk Drivers:</h4>
                          {selectedProfile.key_churn_drivers && selectedProfile.key_churn_drivers.map((driver, index) => (
                            <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem', color: 'var(--secondary)' }}>
                              <AlertTriangle size={16} /> <span>{driver}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Playbooks */}
                      <div className="card">
                        <h3 className="chart-title"><CheckCircle size={18} style={{ color: 'var(--success)' }} /> Actionable Retention Playbooks</h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
                          Custom retention plays generated by the explainer engine to target this customer's active churn risks.
                        </p>
                        
                        {getPlaybook(selectedProfile.key_churn_drivers, selectedProfile.first_name).map((pb, idx) => (
                          <div key={idx} className="recommendation-card">
                            <h4 style={{ color: 'var(--success)', fontSize: '1rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                              {idx + 1}. {pb.action}
                            </h4>
                            <p style={{ fontSize: '0.9rem', color: '#D1D1DB' }}>{pb.desc}</p>
                          </div>
                        ))}

                        {/* AI Email Campaign Assistant */}
                        <div style={{ borderTop: '1px solid var(--border-card)', paddingTop: '1.25rem', marginTop: '1.5rem' }}>
                          <h4 style={{ fontSize: '0.95rem', color: 'var(--text-heading)', marginBottom: '0.75rem' }}>📧 Outreach Campaign Assistant</h4>
                          <button 
                            className="btn btn-secondary" 
                            style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
                            onClick={() => generateEmailDraft(selectedProfile)}
                          >
                            Generate Outreach Email Template
                          </button>
                        </div>

                        {showEmailDraft && emailDraft && (
                          <div style={{ marginTop: '1rem', backgroundColor: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-card)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                              <strong style={{ fontSize: '0.85rem', color: 'var(--text-heading)' }}>Interactive Composer:</strong>
                              <button 
                                className="btn btn-secondary" 
                                style={{ width: 'auto', padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                                onClick={() => {
                                  navigator.clipboard.writeText(`Subject: ${emailDraft.subject}\n\n${emailDraft.body}`);
                                  showNotification("success", "Email draft copied to clipboard!");
                                }}
                              >
                                Copy Draft
                              </button>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Subject:</span>
                                <input 
                                  type="text" 
                                  className="text-input" 
                                  value={emailDraft.subject} 
                                  onChange={e => setEmailDraft({ ...emailDraft, subject: e.target.value })}
                                  style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem', backgroundColor: 'rgba(255,255,255,0.04)' }}
                                />
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Message:</span>
                                <textarea 
                                  className="text-input" 
                                  rows={8} 
                                  value={emailDraft.body} 
                                  onChange={e => setEmailDraft({ ...emailDraft, body: e.target.value })}
                                  style={{ padding: '0.5rem', fontSize: '0.8rem', fontFamily: 'inherit', resize: 'vertical', backgroundColor: 'rgba(255,255,255,0.04)' }}
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <Search size={36} style={{ marginBottom: '1rem' }} />
                    <p>Select an active customer profile from the search boxes above to review details.</p>
                  </div>
                )}
              </div>
            )}

            {/* ================= TAB 4: DATABASE EXPLORER ================= */}
            {activeTab === 'explorer' && (
              <div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>📂 Live Database Schema Explorer</h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                  Query real-time database structures. Supports row filtering.
                </p>

                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  {/* Select Table header */}
                  <div style={{ display: 'flex', gap: '0.5rem', padding: '1rem', backgroundColor: 'rgba(255,255,255,0.01)', borderBottom: '1px solid var(--border-card)', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-muted)' }}>SELECT TABLE:</span>
                    {['customers', 'subscriptions', 'customer_activity', 'churn_predictions'].map(tbl => (
                      <button 
                        key={tbl}
                        className={`btn btn-secondary ${dbTable === tbl ? 'active' : ''}`}
                        onClick={() => setDbTable(tbl)}
                        style={{ width: 'auto', padding: '0.4rem 1rem', fontSize: '0.85rem', border: dbTable === tbl ? '1px solid var(--primary)' : '1px solid var(--border-card)' }}
                      >
                        {tbl}
                      </button>
                    ))}
                  </div>

                  {/* Render select table */}
                  <div style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                      <thead>
                        {dbTable === 'customers' && (
                          <tr>
                            <th>ID</th>
                            <th>First Name</th>
                            <th>Last Name</th>
                            <th>Email</th>
                            <th>Gender</th>
                            <th>Age</th>
                            <th>Geography</th>
                          </tr>
                        )}
                        {dbTable === 'subscriptions' && (
                          <tr>
                            <th>ID</th>
                            <th>Customer ID</th>
                            <th>Plan Name</th>
                            <th>Monthly Rate</th>
                            <th>Tenure (Mos)</th>
                            <th>Contract Type</th>
                            <th>Billing Type</th>
                            <th>Churned</th>
                          </tr>
                        )}
                        {dbTable === 'customer_activity' && (
                          <tr>
                            <th>ID</th>
                            <th>Customer ID</th>
                            <th>Activity Date</th>
                            <th>Logins (30d)</th>
                            <th>Support Tickets</th>
                            <th>Data Usage</th>
                          </tr>
                        )}
                        {dbTable === 'churn_predictions' && (
                          <tr>
                            <th>ID</th>
                            <th>Customer ID</th>
                            <th>Prediction Date</th>
                            <th>Churn Prob</th>
                            <th>Predicted Churn</th>
                            <th>Risk Segment</th>
                            <th>Drivers</th>
                          </tr>
                        )}
                      </thead>
                      <tbody>
                        {dbTable === 'customers' && customers.slice(0, 15).map(r => (
                          <tr key={r.id}>
                            <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.id.slice(0,8)}...</td>
                            <td>{r.first_name}</td>
                            <td>{r.last_name}</td>
                            <td>{r.email}</td>
                            <td>{r.gender}</td>
                            <td>{r.age}</td>
                            <td>{r.geography}</td>
                          </tr>
                        ))}
                        {dbTable === 'subscriptions' && subscriptions.slice(0, 15).map(r => (
                          <tr key={r.id}>
                            <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.id.slice(0,8)}...</td>
                            <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.customer_id.slice(0,8)}...</td>
                            <td>{r.plan_name}</td>
                            <td>₹{r.monthly_rate}</td>
                            <td>{r.tenure_months}</td>
                            <td>{r.contract_type}</td>
                            <td>{r.paperless_billing ? 'Paperless' : 'Standard'}</td>
                            <td>
                              <span className={`risk-badge ${r.has_churned ? 'high' : 'low'}`}>
                                {r.has_churned ? 'Yes' : 'No'}
                              </span>
                            </td>
                          </tr>
                        ))}
                        {dbTable === 'customer_activity' && activities.slice(0, 15).map(r => (
                          <tr key={r.id}>
                            <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.id.slice(0,8)}...</td>
                            <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.customer_id.slice(0,8)}...</td>
                            <td>{r.activity_date}</td>
                            <td>{r.logins_last_30_days}</td>
                            <td>{r.support_tickets_opened}</td>
                            <td>{r.data_usage_gb} GB</td>
                          </tr>
                        ))}
                        {dbTable === 'churn_predictions' && predictions.slice(0, 15).map(r => (
                          <tr key={r.id}>
                            <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.id.slice(0,8)}...</td>
                            <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.customer_id.slice(0,8)}...</td>
                            <td>{new Date(r.prediction_date).toLocaleDateString()}</td>
                            <td style={{ fontWeight: 'bold' }}>{(r.churn_probability * 100).toFixed(1)}%</td>
                            <td>{r.predicted_label === 1 ? '⚠️ CHURN' : '✅ KEEP'}</td>
                            <td>
                              <span className={`risk-badge ${r.risk_segment.toLowerCase()}`}>
                                {r.risk_segment}
                              </span>
                            </td>
                            <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                              {r.key_churn_drivers ? (Array.isArray(r.key_churn_drivers) ? r.key_churn_drivers.join(', ') : r.key_churn_drivers) : 'None'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ padding: '1rem', textAlign: 'right', borderTop: '1px solid var(--border-card)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Showing top 15 preview rows of {dbTable} table
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'ingest-data' && (
              <div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>📥 Data Management Hub</h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
                  Add individual customer records manually or upload bulk spreadsheets via CSV.
                </p>

                <div className="profile-grid">
                  {/* Left Column: Form */}
                  <div className="card">
                    <h3 className="chart-title">➕ Add Single Customer</h3>
                    
                    {/* Demo Presets Bar */}
                    <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1rem' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>Demo presets:</span>
                      <button 
                        type="button"
                        className="btn btn-secondary" 
                        style={{ width: 'auto', padding: '0.3rem 0.75rem', fontSize: '0.75rem', margin: 0 }}
                        onClick={() => loadPreset('high_risk')}
                      >
                        Load High-Risk Profile
                      </button>
                      <button 
                        type="button"
                        className="btn btn-secondary" 
                        style={{ width: 'auto', padding: '0.3rem 0.75rem', fontSize: '0.75rem', margin: 0 }}
                        onClick={() => loadPreset('low_risk')}
                      >
                        Load Low-Risk Profile
                      </button>
                    </div>
                    <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group">
                          <label className="form-label">First Name</label>
                          <input type="text" className="text-input" required value={formData.first_name} onChange={e => setFormData({...formData, first_name: e.target.value})} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Last Name</label>
                          <input type="text" className="text-input" required value={formData.last_name} onChange={e => setFormData({...formData, last_name: e.target.value})} />
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input type="email" className="text-input" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                        <div className="form-group">
                          <label className="form-label">Gender</label>
                          <select className="select-input" value={formData.gender} onChange={e => setFormData({...formData, gender: e.target.value})}>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Age</label>
                          <input type="number" min="18" max="120" className="text-input" required value={formData.age} onChange={e => setFormData({...formData, age: parseInt(e.target.value)}) } />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Geography</label>
                          <select className="select-input" value={formData.geography} onChange={e => setFormData({...formData, geography: e.target.value})}>
                            <option value="Maharashtra">Maharashtra</option>
                            <option value="Karnataka">Karnataka</option>
                            <option value="Tamil Nadu">Tamil Nadu</option>
                            <option value="Delhi">Delhi</option>
                            <option value="Uttar Pradesh">Uttar Pradesh</option>
                            <option value="Gujarat">Gujarat</option>
                            <option value="Telangana">Telangana</option>
                            <option value="Kerala">Kerala</option>
                            <option value="West Bengal">West Bengal</option>
                            <option value="Rajasthan">Rajasthan</option>
                          </select>
                        </div>
                      </div>

                      <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1rem', margin: '0.5rem 0' }}></div>
                      <h4 style={{ fontSize: '1rem', color: 'var(--text-heading)', marginBottom: '0.5rem' }}>Subscription & Plan Details</h4>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group">
                          <label className="form-label">Plan Name</label>
                          <select className="select-input" value={formData.plan_name} onChange={e => setFormData({...formData, plan_name: e.target.value})}>
                            <option value="Basic">Basic</option>
                            <option value="Standard">Standard</option>
                            <option value="Premium">Premium</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Monthly Rate (₹)</label>
                          <input type="number" step="0.01" min="0" className="text-input" required value={formData.monthly_rate} onChange={e => setFormData({...formData, monthly_rate: parseFloat(e.target.value)}) } />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group">
                          <label className="form-label">Tenure (Months)</label>
                          <input type="number" min="0" className="text-input" required value={formData.tenure_months} onChange={e => setFormData({...formData, tenure_months: parseInt(e.target.value)}) } />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Contract Type</label>
                          <select className="select-input" value={formData.contract_type} onChange={e => setFormData({...formData, contract_type: e.target.value})}>
                            <option value="Month-to-month">Month-to-month</option>
                            <option value="One year">One year</option>
                            <option value="Two year">Two year</option>
                          </select>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group">
                          <label className="form-label">Paperless Billing</label>
                          <select className="select-input" value={formData.paperless_billing ? 'true' : 'false'} onChange={e => setFormData({...formData, paperless_billing: e.target.value === 'true'})}>
                            <option value="true">Yes</option>
                            <option value="false">No</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Payment Method</label>
                          <select className="select-input" value={formData.payment_method} onChange={e => setFormData({...formData, payment_method: e.target.value})}>
                            <option value="Electronic check">Electronic check</option>
                            <option value="Mailed check">Mailed check</option>
                            <option value="Bank transfer">Bank transfer</option>
                            <option value="Credit card">Credit card</option>
                          </select>
                        </div>
                      </div>

                      <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1rem', margin: '0.5rem 0' }}></div>
                      <h4 style={{ fontSize: '1rem', color: 'var(--text-heading)', marginBottom: '0.5rem' }}>Usage & Engagement Details</h4>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                        <div className="form-group">
                          <label className="form-label">Logins (30d)</label>
                          <input type="number" min="0" max="100" className="text-input" required value={formData.logins_last_30_days} onChange={e => setFormData({...formData, logins_last_30_days: parseInt(e.target.value)}) } />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Support Tickets</label>
                          <input type="number" min="0" max="20" className="text-input" required value={formData.support_tickets_opened} onChange={e => setFormData({...formData, support_tickets_opened: parseInt(e.target.value)}) } />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Data Usage (GB)</label>
                          <input type="number" step="0.1" min="0" className="text-input" required value={formData.data_usage_gb} onChange={e => setFormData({...formData, data_usage_gb: parseFloat(e.target.value)}) } />
                        </div>
                      </div>

                      <button type="submit" className="btn" style={{ marginTop: '1rem' }} disabled={actionLoading}>
                        Save Customer & Predict Churn
                      </button>
                    </form>
                  </div>

                  {/* Right Column: Upload */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div className="card">
                      <h3 className="chart-title">📄 Upload Customer CSV</h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                        Ingest a batch of customers simultaneously. The backend will automatically generate database keys and run ML predictions.
                      </p>
                      
                      <form onSubmit={handleCsvUpload} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                        <div style={{ border: '2px dashed var(--border-card)', borderRadius: '12px', padding: '2rem 1.5rem', textAlign: 'center', backgroundColor: 'rgba(255,255,255,0.01)' }}>
                          <Database size={36} style={{ color: 'var(--primary)', marginBottom: '1rem' }} />
                          <input 
                            type="file" 
                            id="csv-file-input" 
                            accept=".csv" 
                            onChange={e => setCsvFile(e.target.files[0])}
                            style={{ display: 'block', margin: '0 auto', fontSize: '0.9rem' }}
                          />
                        </div>
                        
                        <button type="submit" className="btn btn-secondary" disabled={actionLoading || !csvFile}>
                          Upload and Process Batch
                        </button>
                      </form>
                    </div>

                    <div className="card">
                      <h3 className="chart-title"><Info size={18} /> Required CSV Structure</h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                        Ensure your CSV file contains the following column headers exactly:
                      </p>
                      <div style={{ backgroundColor: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px', fontFamily: 'monospace', fontSize: '0.8rem', overflowX: 'auto', border: '1px solid var(--border-card)' }}>
                        first_name, last_name, email, gender, age, geography, plan_name, monthly_rate, tenure_months, contract_type, paperless_billing, payment_method, logins_last_30_days, support_tickets_opened, data_usage_gb
                      </div>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '1rem' }}>
                        * Note: <code>paperless_billing</code> accepts <code>1</code> (True) or <code>0</code> (False).
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
      
      {/* SVG Gradient declaration for logo shield */}
      <svg width="0" height="0">
        <linearGradient id="gradient-logo" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--secondary)" />
          <stop offset="100%" stopColor="var(--primary)" />
        </linearGradient>
      </svg>
    </div>
  )
}
