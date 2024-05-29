# Infrastructure

### Authenticate to github packages

Get classic token from github and create a file in your home directory called `~/.npmrc` with the following content:

```
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
@sensand:registry=https://npm.pkg.github.com/
```

More information: [text](https://github.com/sensand/blockbase/blob/main/docs/docs/infrastructure/index.md)