// components/ErrorBoundary.jsx — catches and displays React errors gracefully
import React from 'react'
import { Button } from './ui'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo)
    this.setState({
      error: error,
      errorInfo: errorInfo
    })

    // You could send error to logging service here
    // logErrorToService(error, errorInfo)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-neutral-50 p-4">
          <div className="max-w-md w-full text-center">
            <div className="text-6xl mb-4">😵</div>
            <h1 className="font-display text-2xl font-bold text-neutral-900 mb-2">
              Oops! Something went wrong
            </h1>
            <p className="text-neutral-600 mb-6">
              We encountered an unexpected error. This has been logged and our team will look into it.
            </p>
            
            <div className="space-y-3">
              <Button onClick={this.handleReset} variant="primary" className="w-full">
                Try Again
              </Button>
              <Button 
                onClick={() => window.location.href = '/dashboard'} 
                variant="secondary" 
                className="w-full"
              >
                Go to Dashboard
              </Button>
            </div>

            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="mt-6 text-left">
                <summary className="cursor-pointer text-sm text-neutral-500 hover:text-neutral-700">
                  Error Details (Development)
                </summary>
                <pre className="mt-2 p-4 bg-neutral-100 rounded-xl text-xs overflow-auto">
                  <strong>Error:</strong> {this.state.error.toString()}
                  <br />
                  <strong>Component Stack:</strong>
                  <br />
                  {this.state.errorInfo.componentStack}
                </pre>
              </details>
            )}
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
