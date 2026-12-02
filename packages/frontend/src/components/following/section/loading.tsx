'use client'
import React from 'react'
import styled from 'styled-components'
// components
import { Loader } from '@/components/loader'

const Container = styled.div`
  position: relative;
  width: 100%;
  min-height: 400px;
`

export const SectionLoading = () => (
  <Container>
    <Loader />
  </Container>
)
