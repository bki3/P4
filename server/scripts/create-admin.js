const path = require('node:path')
const readline = require('node:readline/promises')
const { Writable } = require('node:stream')
const { MongoClient } = require('mongodb')
const argon2 = require('argon2')

require('dotenv').config({
  path: path.join(__dirname, '..', '.env'),
})

async function createAdmin() {
  const uri = process.env.MONGODB_URI
  const databaseName = process.env.MONGODB_DB

  if (!uri || !databaseName) {
    console.error('Missing MongoDB settings in server/.env.')
    process.exitCode = 1
    return
  }

  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 10000,
  })

  let prompts
  let hideInput = false

  // Hide password characters without putting passwords
  // in commands, environment files, or terminal history.
  const output = new Writable({
    write(chunk, encoding, callback) {
      if (!hideInput) {
        process.stdout.write(chunk, encoding)
      }

      callback()
    },
  })

  try {
    await client.connect()

    const admins = client
      .db(databaseName)
      .collection('admins')

    // Prevent this setup script from replacing an account.
    const existingAdmin = await admins.findOne(
      {},
      { projection: { _id: 1 } },
    )

    if (existingAdmin) {
      console.log(
        'An admin account already exists. No changes were made.',
      )
      return
    }

    await admins.createIndex(
      { username: 1 },
      { unique: true },
    )

    prompts = readline.createInterface({
      input: process.stdin,
      output,
      terminal: true,
    })

    const username = (
      await prompts.question('Choose an admin username: ')
    )
      .trim()
      .toLowerCase()

    if (!/^[a-z0-9._-]{3,50}$/.test(username)) {
      throw new Error(
        'Use 3–50 characters: lowercase letters, numbers, dots, underscores, or hyphens.',
      )
    }

    async function askPassword(label) {
      process.stdout.write(label)
      hideInput = true

      try {
        return await prompts.question('')
      } finally {
        hideInput = false
        process.stdout.write('\n')
      }
    }

    const password = await askPassword(
      'Choose a password (at least 14 characters): ',
    )

    const confirmation = await askPassword(
      'Enter the password again: ',
    )

    if (password.length < 14 || password.length > 128) {
      throw new Error(
        'Your password must contain 14–128 characters.',
      )
    }

    if (password !== confirmation) {
      throw new Error('Passwords do not match.')
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    })

    await admins.insertOne({
      username,
      passwordHash,
      role: 'admin',
      createdAt: new Date(),
    })

    console.log('Admin account created successfully.')
  } finally {
    prompts?.close()
    output.end()
    await client.close()
  }
}

createAdmin().catch((error) => {
  if (error.code === 11000) {
    console.error('That admin username already exists.')
  } else {
    console.error('Admin setup failed:', error.message)
  }

  process.exitCode = 1
})