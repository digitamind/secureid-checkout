import '@testing-library/jest-dom'
import { beforeEach, vi } from 'vitest'
import { setRuntimeConfigForTests } from '../config/runtimeConfig'

beforeEach(() => {
  setRuntimeConfigForTests(null)
  vi.restoreAllMocks()
})

