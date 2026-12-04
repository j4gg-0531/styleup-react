require('dotenv').config()
const express = require('express')
const router = express.Router()
const authService = require('../services/auth.service')
const authMiddleware = require('../middleware/auth')

function responderErrorRegistro(res, error) {
  const camposDuplicados = error.meta?.target || []
  if (error.code === 'P2002' && ['correo', 'cedula_cliente', 'cedula_barbero'].some((campo) => camposDuplicados.includes(campo))) {
    return res.status(409).json({ error: 'El correo o cédula ya están registrados.' })
  }
  if (error.code === 'P2000') {
    return res.status(400).json({ error: 'Uno de los campos supera la longitud permitida. La cédula admite hasta 10 dígitos.' })
  }
  if (error.code === 'P2003') {
    return res.status(400).json({ error: 'La especialidad seleccionada no existe.' })
  }
  console.error('[registro] No se pudo crear la cuenta:', error.code || error.name)
  return res.status(500).json({ error: 'No se pudo crear la cuenta en el servidor. Intenta de nuevo en unos momentos.' })
}

router.post('/login/cliente', async (req, res) => {
  try {
    const result = await authService.loginCliente(req.body.correo, req.body.contrasena)
    res.json({ ...result, cedula: result.cedula || null })
  } catch (error) {
    res.status(401).json({ error: error.message })
  }
})

router.post('/login/barbero', async (req, res) => {
  try {
    const result = await authService.loginBarbero(req.body.correo, req.body.contrasena)
    res.json({ ...result, cedula: result.cedula || null })
  } catch (error) {
    res.status(401).json({ error: error.message })
  }
})

router.post('/registro/cliente', async (req, res) => {
  try {
    const result = await authService.registrarCliente(req.body)
    res.status(201).json(result)
  } catch (error) {
    responderErrorRegistro(res, error)
  }
})

router.post('/registro/barbero', async (req, res) => {
  try {
    const result = await authService.registrarBarbero(req.body)
    res.status(201).json(result)
  } catch (error) {
    responderErrorRegistro(res, error)
  }
})

router.post('/login/barberia', async (req, res) => {
  try {
    const result = await authService.loginBarberia(req.body.correo, req.body.contrasena)
    res.json(result)
  } catch (error) {
    res.status(401).json({ error: error.message })
  }
})

router.post('/registro/barberia', async (req, res) => {
  try {
    const result = await authService.registrarBarberia(req.body)
    res.status(201).json(result)
  } catch (error) {
    responderErrorRegistro(res, error)
  }
})

router.put('/password', authMiddleware, async (req, res) => {
  try {
    await authService.cambiarPassword(req.usuario, req.body.passwordActual, req.body.passwordNueva)
    res.json({ mensaje: 'Contraseña actualizada' })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

module.exports = router
