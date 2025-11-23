import { useEffect, useRef, useState, useCallback } from 'react'
import {
  Alert, Avatar, Button, Card, CardActions, CardContent, CardHeader, InputAdornment,
  Paper, Stack, TextField, Typography, Box, LinearProgress, Fade,
  useTheme, useMediaQuery
} from '@mui/material'
import VerifiedIcon from '@mui/icons-material/Verified'
import EmailIcon from '@mui/icons-material/Email'
import PhoneIcon from '@mui/icons-material/PhoneIphone'
import LockIcon from '@mui/icons-material/Lock'
import PersonIcon from '@mui/icons-material/Person'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import RefreshIcon from '@mui/icons-material/Refresh'
import { isEmail, isPhone } from '../../utils/validation'
import { getInitialState } from '../../rootState.js'
import apiService from '../../services/api.js'

const DRAFT_KEY = 'signupDraft_v1'

export default function Signup({ state, persist, setState }) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))

  const [form, setForm] = useState({ name: '', email: '', mobile: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [progress, setProgress] = useState(0)
  const mounted = useRef(false)

  // Calculate form completion progress
  useEffect(() => {
    let completed = 0
    const total = 5
    if (form.name.trim()) completed++
    if (isEmail(form.email)) completed++
    if (isPhone(form.mobile)) completed++
    if (form.password.length >= 8) completed++
    if (form.confirm && form.password === form.confirm) completed++
    setProgress((completed / total) * 100)
  }, [form])

  // ---- draft persistence helpers ----
  const saveDraft = useCallback((next = {}) => {
    const payload = { form, ...next }
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload))
    } catch {
      // Ignore localStorage errors
    }
  }, [form])

  const loadDraft = () => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (!raw) return
      const data = JSON.parse(raw)
      if (data?.form) setForm(prev => ({ ...prev, ...data.form }))
    } catch {
      // Ignore localStorage errors
    }
  }

  const clearDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY)
    } catch {
      // Ignore localStorage errors
    }
  }

  // Rehydrate once on mount
  useEffect(() => {
    if (mounted.current) return
    mounted.current = true
    loadDraft()
  }, [])

  // Save draft whenever anything important changes
  useEffect(() => {
    saveDraft()
  }, [saveDraft])

  // ---- Field handlers ----
  const handleBlur = (field) => () => setTouched(prev => ({ ...prev, [field]: true }))

  const handleFormChange = (field) => (e) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }))
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }))
  }

  const handleMobileChange = (e) => {
    const value = e.target.value.replace(/[^0-9]/g, '').slice(0, 10)
    setForm(prev => ({ ...prev, mobile: value }))
    if (errors.mobile) setErrors(prev => ({ ...prev, mobile: '' }))
  }

  const canContinue =
    form.name &&
    isEmail(form.email) &&
    isPhone(form.mobile) &&
    form.password.length >= 8 &&
    form.password === form.confirm

  // ---- Continue ----
  const handleContinue = async () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Name is required'
    if (!isEmail(form.email)) errs.email = 'Valid email address is required'
    if (!isPhone(form.mobile)) errs.mobile = 'Valid 10-digit mobile number is required'
    if (form.password.length < 8) errs.password = 'Password must be at least 8 characters'
    if (form.password !== form.confirm) errs.confirm = 'Passwords do not match'

    setTouched({ name: true, email: true, mobile: true, password: true, confirm: true })
    setErrors(errs)
    if (Object.keys(errs).length) return

    try {
      // Register user with backend API
      const userData = {
        name: form.name.trim(),
        email: form.email.toLowerCase(),
        mobile: form.mobile,
        password: form.password
      }

      const response = await apiService.register(userData)

      // Create state with user data
      const fresh = getInitialState()
      const merged = {
        ...fresh,
        userData: {
          ...fresh.userData,
          name: form.name.trim(),
          email: form.email.toLowerCase(),
          mobile: form.mobile,
          userId: response.user.id
        },
        currentUser: form.email.toLowerCase(),
        currentStep: 'kyc',
        emailVerified: true,
        mobileVerified: true,
      }

      clearDraft()
      setState(merged)

    } catch (error) {
      if (error.message.includes('email') && error.message.includes('exists')) {
        setErrors({ email: 'An account with this email already exists' })
      } else if (error.message.includes('mobile') && error.message.includes('exists')) {
        setErrors({ mobile: 'An account with this phone number already exists' })
      } else {
        setErrors({ general: error.message || 'Registration failed. Please try again.' })
      }
    }
  }

  const getFieldColor = (field) => {
    if (errors[field]) return 'error'
    if (touched[field] && form[field]) return 'success'
    return 'primary'
  }

  return (
    <Box sx={{
      minHeight: 'auto',
      py: { xs: 2, sm: 3, md: 2 },
      px: { xs: 1, sm: 2 },
      mb: { xs: 2, sm: 0 } // Add bottom margin for mobile
    }}>
      <Box sx={{ maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={{ xs: 2, sm: 3, md: 0 }}
          alignItems="stretch"
          sx={{ width: '100%' }}
        >
          {/* Hero Section */}
          <Paper
            elevation={8}
            sx={{
              p: { xs: 2, sm: 3, md: 4 },
              bgcolor: 'primary.main',
              background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
              color: '#fff',
              flex: { xs: 1, md: 0.45 },
              borderTopRightRadius: { xs: 2, sm: 3, md: 0 },
              borderBottomRightRadius: { xs: 2, sm: 3, md: 0 },
              borderTopLeftRadius: { xs: 2, sm: 3, md: 15 },
              borderBottomLeftRadius: { xs: 2, sm: 3, md: 15 },
              display: { xs: 'none', md: 'flex' }, // Hide in mobile view
              flexDirection: 'column',
              justifyContent: 'center',
              position: 'relative',
              overflow: 'hidden',
              minHeight: { xs: 300, md: 'auto' },
              '&::before': {
                content: '""',
                position: 'absolute',
                top: -50,
                right: -50,
                width: 100,
                height: 100,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.1)'
              }
            }}
          >
            <Box sx={{ position: 'relative', zIndex: 1 }}>
              <Stack alignItems="center" spacing={{ xs: 2, md: 3 }} textAlign="center" sx={{ width: '100%' }}>
                <Avatar sx={{
                  width: { xs: 60, md: 80 },
                  height: { xs: 60, md: 80 },
                  bgcolor: 'rgba(255,255,255,0.2)',
                  backdropFilter: 'blur(10px)'
                }}>
                  <VerifiedIcon sx={{ fontSize: { xs: 30, md: 40 } }} />
                </Avatar>
                <Typography
                  variant={isMobile ? 'h5' : 'h4'}
                  fontWeight={800}
                  gutterBottom
                  sx={{ fontSize: { xs: '1.5rem', sm: '2rem', md: '2.5rem' } }}
                >
                  Secure Digital Onboarding
                </Typography>
                <Typography
                  variant={isMobile ? 'body1' : 'h6'}
                  sx={{ opacity: 0.9, fontWeight: 300, fontSize: { xs: '0.9rem', sm: '1rem', md: '1.25rem' } }}
                >
                  Join thousands of users in our secure platform
                </Typography>
                <Box sx={{ mt: { xs: 1, md: 2 } }}>
                  {[1, 2, 3].map((item) => (
                    <Stack key={item} direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                      <CheckCircleIcon sx={{ fontSize: { xs: 18, md: 20 }, opacity: 0.9 }} />
                      <Typography variant="body2" sx={{ opacity: 0.9, fontSize: { xs: '0.8rem', sm: '0.875rem' } }}>
                        {['Bank-level security', 'Instant verification', '24/7 Support'][item - 1]}
                      </Typography>
                    </Stack>
                  ))}
                </Box>
              </Stack>
            </Box>
          </Paper>

          {/* Form Section */}
          <Fade in timeout={1000}>
            <Card
              sx={{
                flex: 1,
                borderTopLeftRadius: { xs: 15, sm: 15, md: 0 },
                borderBottomLeftRadius: { xs: 15, sm: 15, md: 0 },
                borderTopRightRadius: 15,
                borderBottomRightRadius: 15,
                boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                borderLeft: { md: 'none' },
                backdropFilter: 'blur(10px)',
                minWidth: 0
              }}
            >
              <CardHeader
                title={
                  <Typography
                    variant={isMobile ? 'h5' : 'h4'}
                    fontWeight={700}
                    color="primary"
                    sx={{ fontSize: { xs: '1.5rem', sm: '2rem', md: '2.125rem' } }}
                  >
                    Create Your Account
                  </Typography>
                }
                subheader={
                  <Typography variant="body1" color="text.secondary" sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
                    Complete your profile to begin the verification process
                  </Typography>
                }
                sx={{
                  px: { xs: 2, sm: 3 },
                  pt: { xs: 2, sm: 3 },
                  '& .MuiCardHeader-content': { width: '100%' }
                }}
              />

              {/* Progress Bar */}
              <Box sx={{ px: { xs: 2, sm: 3 }, pt: { xs: 0, sm: 1 } }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: '0.7rem', sm: '0.75rem' } }}>
                    Profile Completion
                  </Typography>
                  <Typography variant="caption" fontWeight={600} sx={{ fontSize: { xs: '0.7rem', sm: '0.75rem' } }}>
                    {Math.round(progress)}%
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={progress}
                  sx={{
                    height: { xs: 4, sm: 6 },
                    borderRadius: 3,
                    backgroundColor: 'grey.100',
                    '& .MuiLinearProgress-bar': {
                      borderRadius: 3,
                      background: 'linear-gradient(90deg, #1976d2 0%, #4dabf5 100%)'
                    }
                  }}
                />
              </Box>

              <CardContent sx={{ px: { xs: 2, sm: 3 }, py: { xs: 2, sm: 3 } }}>
                <Stack spacing={{ xs: 2, sm: 3 }}>
                  {/* Name Field */}
                  <TextField
                    label="Full Name"
                    value={form.name}
                    error={!!errors.name && touched.name}
                    helperText={errors.name || (touched.name && 'Your legal name as per official documents')}
                    onChange={handleFormChange('name')}
                    onBlur={handleBlur('name')}
                    fullWidth
                    color={getFieldColor('name')}
                    size={isMobile ? 'small' : 'medium'}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <PersonIcon fontSize={isMobile ? 'small' : 'medium'} color={getFieldColor('name')} />
                        </InputAdornment>
                      ),
                    }}
                  />

                  {/* Email Field (No OTP) */}
                  <Box>
                    <TextField
                      label="Email Address"
                      type="email"
                      value={form.email}
                      error={!!errors.email && touched.email}
                      helperText={errors.email || (isEmail(form.email) ? '✓ Valid email' : touched.email ? "Enter a valid email address" : '')}
                      onChange={handleFormChange('email')}
                      onBlur={handleBlur('email')}
                      fullWidth
                      color={isEmail(form.email) ? 'success' : getFieldColor('email')}
                      size={isMobile ? 'small' : 'medium'}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <EmailIcon fontSize={isMobile ? 'small' : 'medium'} color={isEmail(form.email) ? 'success' : getFieldColor('email')} />
                          </InputAdornment>
                        ),
                      }}
                      sx={{
                        '& .MuiFormHelperText-root': {
                          position: 'absolute',
                          bottom: -20,
                          whiteSpace: 'nowrap'
                        },
                        '& .MuiOutlinedInput-root': {
                          backgroundColor: isEmail(form.email) ? 'success.50' : 'background.paper',
                          '& fieldset': {
                            borderColor: isEmail(form.email) ? 'success.main' : undefined,
                            borderWidth: isEmail(form.email) ? 2 : 1,
                          },
                        }
                      }}
                    />
                  </Box>

                  {/* Mobile Field (No OTP) */}
                  <Box>
                    <TextField
                      label="Mobile Number"
                      value={form.mobile}
                      error={!!errors.mobile && touched.mobile}
                      helperText={errors.mobile || (isPhone(form.mobile) ? '✓ Valid Indian mobile number' : touched.mobile ? "Enter 10-digit Indian mobile number" : '')}
                      onChange={handleMobileChange}
                      onBlur={handleBlur('mobile')}
                      fullWidth
                      color={isPhone(form.mobile) ? 'success' : getFieldColor('mobile')}
                      size={isMobile ? 'small' : 'medium'}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PhoneIcon fontSize={isMobile ? 'small' : 'medium'} color={isPhone(form.mobile) ? 'success' : getFieldColor('mobile')} />
                          </InputAdornment>
                        ),
                      }}
                      sx={{
                        '& .MuiFormHelperText-root': {
                          position: 'absolute',
                          bottom: -20,
                          whiteSpace: 'nowrap'
                        },
                        '& .MuiOutlinedInput-root': {
                          backgroundColor: isPhone(form.mobile) ? 'success.50' : 'background.paper',
                          '& fieldset': {
                            borderColor: isPhone(form.mobile) ? 'success.main' : undefined,
                            borderWidth: isPhone(form.mobile) ? 2 : 1,
                          },
                        }
                      }}
                    />
                  </Box>

                  {/* Password Fields */}
                  <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
                    <TextField
                      type="password"
                      label="Password"
                      value={form.password}
                      error={!!errors.password && touched.password}
                      helperText={errors.password || 'Minimum 8 characters with letters and numbers'}
                      onChange={handleFormChange('password')}
                      onBlur={handleBlur('password')}
                      fullWidth
                      color={getFieldColor('password')}
                      size={isMobile ? 'small' : 'medium'}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <LockIcon fontSize={isMobile ? 'small' : 'medium'} color={getFieldColor('password')} />
                          </InputAdornment>
                        ),
                      }}
                    />
                    <TextField
                      type="password"
                      label="Confirm Password"
                      value={form.confirm}
                      error={!!errors.confirm && touched.confirm}
                      helperText={errors.confirm || 'Re-enter your password to confirm'}
                      onChange={handleFormChange('confirm')}
                      onBlur={handleBlur('confirm')}
                      fullWidth
                      color={getFieldColor('confirm')}
                      size={isMobile ? 'small' : 'medium'}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <LockIcon fontSize={isMobile ? 'small' : 'medium'} color={getFieldColor('confirm')} />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Box>

                  {/* Status Alert */}
                  <Fade in>
                    <Alert
                      severity={canContinue ? 'success' : 'info'}
                      variant="outlined"
                      sx={{
                        borderRadius: 1.1,
                        border: '1px solid',
                        '& .MuiAlert-message': { width: '100%' }
                      }}
                    >
                      <Box sx={{
                        display: 'flex',
                        flexDirection: { xs: 'column', sm: 'row' },
                        justifyContent: 'space-between',
                        alignItems: { xs: 'stretch', sm: 'center' },
                        gap: 1
                      }}>
                        <Typography variant="body2" sx={{ fontSize: { xs: '0.8rem', sm: '0.875rem' } }}>
                          {canContinue
                            ? 'All set! Your account is ready to be created.'
                            : 'Complete all fields to continue.'}
                        </Typography>
                        {!canContinue && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <RefreshIcon
                              fontSize="small"
                              sx={{ cursor: 'pointer', fontSize: { xs: '0.8rem', sm: '1rem' } }}
                              onClick={loadDraft}
                              title="Reload saved draft"
                            />
                          </Box>
                        )}
                      </Box>
                    </Alert>
                  </Fade>
                </Stack>
              </CardContent>

              <CardActions sx={{ p: { xs: 2, sm: 3 }, pt: 0, pb: { xs: 4, sm: 3 } }}>
                <Button
                  fullWidth
                  disabled={!canContinue}
                  onClick={handleContinue}
                  variant="contained"
                  size="large"
                  sx={{
                    height: { xs: 48, sm: 56 },
                    borderRadius: 1.1,
                    fontSize: { xs: '1rem', sm: '1.1rem' },
                    fontWeight: 600,
                    background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
                    boxShadow: '0 4px 15px rgba(25, 118, 210, 0.3)',
                    '&:hover': {
                      boxShadow: '0 6px 20px rgba(25, 118, 210, 0.4)',
                      transform: 'translateY(-1px)'
                    },
                    '&:disabled': { background: 'grey.300' },
                    transition: 'all 0.3s ease'
                  }}
                >
                  Create Account & Continue
                </Button>
              </CardActions>
            </Card>
          </Fade>
        </Stack>
      </Box>
    </Box>
  )
}
